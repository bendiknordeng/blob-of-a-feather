// WebGPU-rendereren. Pass: skygge → HDR-scene (MSAA) → AO → bloom → sluttbilde. Partikler simuleres i compute.
import { STRIDE } from './geo.js';
import { SKY, MESH, PARTICLE, PARTICLE_SIM, GLOW, AO, BLUR, POST } from './shaders.js';

const HDR = 'rgba16float', DEPTH = 'depth32float', NP = 6144, AMB = 3000, MAXI = 1024;

// Små matrisehjelpere (kolonnevis)
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const persp = (fy, as, n, f) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, f / (n - f), -1, 0, 0, (n * f) / (n - f), 0]); };
const ortho = (w, h, n, f) => new Float32Array([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, 1 / (n - f), 0, 0, 0, n / (n - f), 1]);
const look = (e, c, up) => {
  const z = nrm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = nrm(crs(up, z)), y = crs(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dt(x, e), -dt(y, e), -dt(z, e), 1]);
};
const nrm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function inv(m) {
  const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]);
  for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } }
  const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o;
}

export class Renderer {
  static async create(canvas) {
    if (!navigator.gpu) throw new Error('ingen-webgpu');
    const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!ad) throw new Error('ingen-webgpu');
    const dev = await ad.requestDevice({ requiredLimits: { maxBufferSize: Math.min(ad.limits.maxBufferSize, 268435456) } });
    return new Renderer(canvas, dev);
  }

  constructor(canvas, dev) {
    this.canvas = canvas; this.d = dev; this.errors = [];
    dev.addEventListener?.('uncapturederror', (e) => { this.errors.push(e.error.message); console.error(e.error.message); });
    this.ctx = canvas.getContext('webgpu'); this.fmt = navigator.gpu.getPreferredCanvasFormat();
    this.ctx.configure({ device: dev, format: this.fmt, alphaMode: 'opaque' });
    this.scale = 1;
    this.frame = new Float32Array(16 * 3 + 4 * 12 + 80);
    this.inst = new Float32Array(MAXI * 24);
    this.spawn = []; this.head = 0;
  }

  buf(data, usage) { const b = this.d.createBuffer({ size: Math.max(16, (data.byteLength + 3) & ~3), usage: usage | GPUBufferUsage.COPY_DST }); this.d.queue.writeBuffer(b, 0, data); return b; }

  init(scene, atlas) {
    const d = this.d, U = GPUBufferUsage;
    this.fb = d.createBuffer({ size: this.frame.byteLength, usage: U.UNIFORM | U.COPY_DST });
    this.ib = d.createBuffer({ size: this.inst.byteLength, usage: U.STORAGE | U.COPY_DST });
    this.pb = d.createBuffer({ size: NP * 64, usage: U.STORAGE | U.COPY_DST });
    this.pu = d.createBuffer({ size: 80, usage: U.UNIFORM | U.COPY_DST });
    // Del den statiske verden i høydeskiver så bare det synlige tegnes
    this.chunks = this.slice(scene.stat);
    this.text = this.upload(scene.text);
    this.meshes = {}; for (const k in scene.meshes) this.meshes[k] = this.upload(scene.meshes[k]);
    const dyn = (nv, ni) => ({ v: new Float32Array(nv * STRIDE), i: new Uint32Array(ni), n: 0, vb: d.createBuffer({ size: nv * STRIDE * 4, usage: U.VERTEX | U.COPY_DST }), ib: d.createBuffer({ size: ni * 4, usage: U.INDEX | U.COPY_DST }) });
    this.dyn = [dyn(6000, 30000), dyn(7000, 36000)]; // ledninger, klumpen

    const T = GPUTextureUsage;
    this.shadow = d.createTexture({ size: [2048, 2048], format: DEPTH, usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING });
    this.cmp = d.createSampler({ compare: 'less', magFilter: 'linear', minFilter: 'linear' });
    this.lin = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    this.atlas = d.createTexture({ size: [atlas.width, atlas.height], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST | T.RENDER_ATTACHMENT });
    d.queue.copyExternalImageToTexture({ source: atlas }, { texture: this.atlas }, [atlas.width, atlas.height]);

    const mod = (code) => d.createShaderModule({ code });
    const mm = mod(MESH), sky = mod(SKY), part = mod(PARTICLE), glow = mod(GLOW), ao = mod(AO), blur = mod(BLUR), post = mod(POST);
    const VF = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, FR = GPUShaderStage.FRAGMENT;
    this.L = d.createBindGroupLayout({ entries: [
      { binding: 0, visibility: VF, buffer: {} }, { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: FR, texture: { sampleType: 'depth' } }, { binding: 3, visibility: FR, sampler: { type: 'comparison' } },
      { binding: 4, visibility: FR, texture: {} }, { binding: 5, visibility: FR, sampler: {} }] });
    this.LS = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: VF, buffer: {} }, { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }] });
    this.bg = d.createBindGroup({ layout: this.L, entries: [{ binding: 0, resource: { buffer: this.fb } }, { binding: 1, resource: { buffer: this.ib } }, { binding: 2, resource: this.shadow.createView() }, { binding: 3, resource: this.cmp }, { binding: 4, resource: this.atlas.createView() }, { binding: 5, resource: this.lin }] });
    this.bgS = d.createBindGroup({ layout: this.LS, entries: [{ binding: 0, resource: { buffer: this.fb } }, { binding: 1, resource: { buffer: this.ib } }] });
    const vb = [{ arrayStride: STRIDE * 4, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }, { shaderLocation: 2, offset: 24, format: 'float32x4' }, { shaderLocation: 3, offset: 40, format: 'float32x4' }] }];
    const pl = d.createPipelineLayout({ bindGroupLayouts: [this.L] }), pls = d.createPipelineLayout({ bindGroupLayouts: [this.LS] });
    const ms = { count: 4 }, ds = (w, c = 'less-equal') => ({ format: DEPTH, depthWriteEnabled: w, depthCompare: c });
    const over = { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
    const pre = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
    const P = (o) => d.createRenderPipeline(o);
    this.pMesh = P({ layout: pl, vertex: { module: mm, entryPoint: 'vs', buffers: vb }, fragment: { module: mm, entryPoint: 'fs', targets: [{ format: HDR }] }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: ds(true), multisample: ms });
    this.pText = P({ layout: pl, vertex: { module: mm, entryPoint: 'vs', buffers: vb }, fragment: { module: mm, entryPoint: 'fs', targets: [{ format: HDR, blend: over }] }, primitive: { topology: 'triangle-list' }, depthStencil: ds(false), multisample: ms });
    this.pShadow = P({ layout: pls, vertex: { module: mm, entryPoint: 'vsShadow', buffers: vb }, primitive: { topology: 'triangle-list' }, depthStencil: { ...ds(true), depthBias: 2, depthBiasSlopeScale: 2 } });
    const auto = (module, target, extra = {}, fsn = 'fs') => P({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: fsn, targets: [target] }, primitive: { topology: 'triangle-list' }, ...extra });
    this.pSky = auto(sky, { format: HDR }, { depthStencil: ds(false), multisample: ms });
    this.pPart = auto(part, { format: HDR, blend: pre }, { primitive: { topology: 'triangle-strip' }, depthStencil: ds(false), multisample: ms });
    this.pGlow = auto(glow, { format: HDR, blend: pre }, { primitive: { topology: 'triangle-strip' }, depthStencil: ds(false, 'always'), multisample: ms });
    this.pAO = auto(ao, { format: 'r8unorm' });
    this.pBox = auto(blur, { format: 'r8unorm' }, {}, 'box');
    this.pFirst = auto(blur, { format: HDR }, {}, 'first'); this.pDown = auto(blur, { format: HDR }, {}, 'down');
    const add = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
    this.pUp = auto(blur, { format: HDR, blend: add }, {}, 'up');
    this.pPost = auto(post, { format: this.fmt });
    this.pSim = d.createComputePipeline({ layout: 'auto', compute: { module: mod(PARTICLE_SIM), entryPoint: 'main' } });
    const g = (p, e) => d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: e.map((r, i) => (r.b !== undefined ? { binding: r.b, resource: r.r } : { binding: i, resource: r })) });
    this.g = g;
    this.bSky = g(this.pSky, [{ buffer: this.fb }]); this.bPart = g(this.pPart, [{ buffer: this.fb }, { buffer: this.pb }]); this.bGlow = g(this.pGlow, [{ buffer: this.fb }]);
    this.bSim = g(this.pSim, [{ buffer: this.pu }, { buffer: this.pb }]);
    this.resize();
  }

  upload(geo) { return { vb: this.buf(new Float32Array(geo.v), GPUBufferUsage.VERTEX), ib: this.buf(new Uint32Array(geo.i), GPUBufferUsage.INDEX), n: geo.i.length }; }

  slice(geo) {
    const H = 6, bins = new Map();
    for (let i = 0; i < geo.i.length; i += 3) {
      const ys = [0, 1, 2].map((k) => geo.v[geo.i[i + k] * STRIDE + 1]), far = geo.v[geo.i[i] * STRIDE + 2] < -16;
      const lo = Math.min(...ys), hi = Math.max(...ys);
      const k = far || hi - lo > 14 ? 'alltid' : Math.floor((lo + hi) / 2 / H);
      if (!bins.has(k)) bins.set(k, { i: [], lo: 1e9, hi: -1e9 });
      const b = bins.get(k); b.i.push(geo.i[i], geo.i[i + 1], geo.i[i + 2]); b.lo = Math.min(b.lo, lo); b.hi = Math.max(b.hi, hi);
    }
    this.svb = this.buf(new Float32Array(geo.v), GPUBufferUsage.VERTEX);
    return [...bins].map(([k, b]) => ({ k, lo: b.lo, hi: b.hi, n: b.i.length, ib: this.buf(new Uint32Array(b.i), GPUBufferUsage.INDEX) }));
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2) * this.scale, w = Math.max(2, Math.round(this.canvas.clientWidth * dpr)), h = Math.max(2, Math.round(this.canvas.clientHeight * dpr));
    if (this.w === w && this.h === h) return;
    this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    const d = this.d, T = GPUTextureUsage, RT = T.RENDER_ATTACHMENT | T.TEXTURE_BINDING;
    for (const t of this.tex || []) t.destroy();
    const mk = (W, H, format, o = {}) => { const t = d.createTexture({ size: [Math.max(1, W), Math.max(1, H)], format, usage: RT, ...o }); this.tex.push(t); return t.createView(); };
    this.tex = [];
    this.vMS = mk(w, h, HDR, { sampleCount: 4, usage: T.RENDER_ATTACHMENT }); this.vZ = mk(w, h, DEPTH, { sampleCount: 4 }); this.vHdr = mk(w, h, HDR);
    const hw = w >> 1, hh = h >> 1;
    this.vAo = mk(hw, hh, 'r8unorm'); this.vAo2 = mk(hw, hh, 'r8unorm');
    this.mips = []; for (let i = 1; i <= 6; i++) this.mips.push(mk(w >> i, h >> i, HDR));
    this.bAo = this.g(this.pAO, [{ buffer: this.fb }, this.vZ]); this.bBox = this.g(this.pBox, [this.vAo, this.lin]);
    this.bDown = this.mips.map((_, i) => this.g(i ? this.pDown : this.pFirst, [i ? this.mips[i - 1] : this.vHdr, this.lin]));
    this.bUp = this.mips.map((m) => this.g(this.pUp, [m, this.lin]));
    this.bPost = this.g(this.pPost, [{ buffer: this.fb }, this.vHdr, this.mips[0], this.vAo2, this.lin]);
  }

  // type: 3 gnist, 4 støv, 5 dun
  emit(p) { if (this.spawn.length < 400) this.spawn.push(p); }

  camera(c, aspect) {
    const f = (30 * Math.PI) / 180; this.fov = f;
    const eye = [c.x + c.ox, c.y + c.oy, c.dist];
    const view = look(eye, [c.x, c.y, 0], [c.roll || 0, 1, 0]);
    const proj = persp(f, aspect, 0.5, Math.max(400, c.dist * 1.3 + 260));
    this.vp = mul(proj, view); this.ivp = inv(this.vp); this.eye = eye; this.cam = c;
    this.vh = 2 * c.dist * Math.tan(f / 2); this.vw = this.vh * aspect;
  }

  // Skjermpunkt (0..1) -> verden i spillplanet z=0
  unproject(sx, sy) {
    const m = this.ivp, a = [sx * 2 - 1, 1 - sy * 2], p = (z) => { const v = [0, 1, 2, 3].map((r) => m[r] * a[0] + m[4 + r] * a[1] + m[8 + r] * z + m[12 + r]); return [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; };
    const e = this.eye, q = p(0.5), k = -e[2] / (q[2] - e[2]);
    return [e[0] + (q[0] - e[0]) * k, e[1] + (q[1] - e[1]) * k];
  }
  project(x, y, z = 0) { const m = this.vp, v = [0, 1, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]); return [(v[0] / v[2]) * 0.5 + 0.5, 0.5 - (v[1] / v[2]) * 0.5]; }

  render(env, items, geos, time, dt) {
    this.resize();
    const d = this.d, q = d.queue, f = this.frame, c = this.cam;
    const sun = nrm(env.sunDir), S = 34;
    const lv = look([c.x + sun[0] * 40, c.y + sun[1] * 40, sun[2] * 40], [c.x, c.y, 0], [0, 1, 0]);
    // rast til hele skyggeteksler, så skyggene ikke kryper
    const lp = ortho(S, S, 1, 110), snap = S / 2048; lv[12] = Math.round(lv[12] / snap) * snap; lv[13] = Math.round(lv[13] / snap) * snap;
    f.set(this.vp, 0); f.set(this.ivp, 16); f.set(mul(lp, lv), 32);
    let o = 48; const put = (...v) => { f.set(v, o); o += 4; };
    put(...this.eye, time); put(this.w, this.h, 1 / this.w, 1 / this.h);
    put(...sun, env.disc); put(...env.sun, env.disc); put(...env.amb, 0); put(...env.ambLow, 0); put(...env.fog, env.fogD);
    put(...env.zenith, env.stars); put(...env.horizon, env.clouds); put(...env.spring); put(...env.post);
    const L = env.lamps.slice(0, 10); put(env.look[0], env.look[1], env.morning, L.length);
    f[52] = this.w; f.fill(0, o); L.forEach((l, i) => { f.set([l.x, l.y, l.z, l.R, ...l.c, l.halo ?? 1], o + i * 8); });
    q.writeBuffer(this.fb, 0, f);

    // Instanser: 0 er identitet for alt statisk, 1 er den dynamiske geometrien (fjæra)
    const I = this.inst, id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1];
    I.set(id, 0); I.set(id, 24);
    items.sort((a, b) => (a.mesh < b.mesh ? -1 : a.mesh > b.mesh ? 1 : 0));
    const n = Math.min(items.length, MAXI - 2), groups = [];
    for (let i = 0; i < n; i++) { const it = items[i], k = (i + 2) * 24; I.set(it.m, k); I.set(it.tint || [1, 1, 1, 1], k + 16); I.set(it.x || [0, 0, 0, 1], k + 20); const g = groups[groups.length - 1]; if (g && g.mesh === it.mesh) g.n++; else groups.push({ mesh: it.mesh, first: i + 2, n: 1 }); }
    q.writeBuffer(this.ib, 0, I, 0, (n + 2) * 24);
    geos.forEach((g, k) => { const D = this.dyn[k]; D.n = Math.min(g.i.length, D.i.length); if (!D.n) return; D.v.set(g.v); D.i.set(g.i); q.writeBuffer(D.vb, 0, D.v, 0, g.v.length); q.writeBuffer(D.ib, 0, D.i, 0, D.n); });

    // Partikler
    if (this.spawn.length) {
      for (const p of this.spawn) { const i = AMB + (this.head = (this.head + 1) % (NP - AMB)); q.writeBuffer(this.pb, i * 64, new Float32Array([p.x, p.y, p.z ?? 0.2, p.life, p.vx, p.vy, p.vz || 0, 0, ...p.c, p.s, p.t, Math.random(), Math.random(), 0])); }
      this.spawn.length = 0;
    }
    q.writeBuffer(this.pu, 0, new Float32Array([c.x, c.y, this.vw, this.vh, time, dt, 0, 0, env.wind[0], env.wind[1], 0, 0, env.particle[0], env.particle[1], 0, 0, ...env.particleCol, 0]));

    const e = d.createCommandEncoder();
    const cp = e.beginComputePass(); cp.setPipeline(this.pSim); cp.setBindGroup(0, this.bSim); cp.dispatchWorkgroups(Math.ceil(NP / 64)); cp.end();
    const world = (p, lo, hi, all) => {
      p.setVertexBuffer(0, this.svb);
      for (const k of this.chunks) { if (k.k === 'alltid' ? !all && k.k === 'alltid' && false : k.hi < lo || k.lo > hi) continue; p.setIndexBuffer(k.ib, 'uint32'); p.drawIndexed(k.n, 1, 0, 0, 0); }
      for (const g of groups) { const m = this.meshes[g.mesh]; p.setVertexBuffer(0, m.vb); p.setIndexBuffer(m.ib, 'uint32'); p.drawIndexed(m.n, g.n, 0, 0, g.first); }
      for (const D of this.dyn) if (D.n) { p.setVertexBuffer(0, D.vb); p.setIndexBuffer(D.ib, 'uint32'); p.drawIndexed(D.n, 1, 0, 0, 1); }
    };
    const sp = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: this.shadow.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
    sp.setPipeline(this.pShadow); sp.setBindGroup(0, this.bgS); world(sp, c.y - 17, c.y + 24); sp.end();

    const mp = e.beginRenderPass({ colorAttachments: [{ view: this.vMS, resolveTarget: this.vHdr, clearValue: [0, 0, 0, 1], loadOp: 'clear', storeOp: 'discard' }], depthStencilAttachment: { view: this.vZ, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
    mp.setPipeline(this.pMesh); mp.setBindGroup(0, this.bg); world(mp, c.y - this.vh, c.y + this.vh, true);
    mp.setPipeline(this.pSky); mp.setBindGroup(0, this.bSky); mp.draw(3);
    mp.setPipeline(this.pText); mp.setBindGroup(0, this.bg); mp.setVertexBuffer(0, this.text.vb); mp.setIndexBuffer(this.text.ib, 'uint32'); mp.drawIndexed(this.text.n, 1, 0, 0, 0);
    if (L.length) { mp.setPipeline(this.pGlow); mp.setBindGroup(0, this.bGlow); mp.draw(4, L.length); }
    mp.setPipeline(this.pPart); mp.setBindGroup(0, this.bPart); mp.draw(4, NP); mp.end();

    const full = (view, p, b, load = 'clear') => { const r = e.beginRenderPass({ colorAttachments: [{ view, loadOp: load, storeOp: 'store', clearValue: [0, 0, 0, 1] }] }); r.setPipeline(p); r.setBindGroup(0, b); r.draw(3); r.end(); };
    full(this.vAo, this.pAO, this.bAo); full(this.vAo2, this.pBox, this.bBox);
    this.mips.forEach((m, i) => full(m, i ? this.pDown : this.pFirst, this.bDown[i]));
    for (let i = this.mips.length - 1; i > 0; i--) full(this.mips[i - 1], this.pUp, this.bUp[i], 'load');
    full(this.ctx.getCurrentTexture().createView(), this.pPost, this.bPost);
    q.submit([e.finish()]);
  }
}
