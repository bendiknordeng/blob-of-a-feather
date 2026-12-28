// All WGSL. Ett sett uniformer (Frame) deles av alle pass.
const FRAME = /* wgsl */ `
struct Lamp { p: vec4f, c: vec4f };
struct Frame {
  vp: mat4x4f, ivp: mat4x4f, light: mat4x4f,
  eye: vec4f, res: vec4f,            // xyz, tid | bredde, høyde, 1/b, 1/h
  sunDir: vec4f, sunCol: vec4f,      // w: himmelsolas styrke
  amb: vec4f, ambLow: vec4f,
  fog: vec4f,                        // rgb, tetthet
  zenith: vec4f, horizon: vec4f,     // w: stjerner | w: skyer
  spring: vec4f,                     // x y, spenning, høyde 0..1
  post: vec4f,                       // eksponering, vignett, blits, støy
  look: vec4f,                       // øyeretning x y, morgen 0..1, nLamper
  lamps: array<Lamp, 10>,
};
@group(0) @binding(0) var<uniform> F: Frame;
fn hash21(p: vec2f) -> f32 { var q = fract(vec3f(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn noise(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2f(1, 0)), u.x), mix(hash21(i + vec2f(0, 1)), hash21(i + vec2f(1, 1)), u.x), u.y);
}
fn fbm(p0: vec2f) -> f32 { var p = p0; var a = 0.5; var s = 0.0; for (var i = 0; i < 5; i++) { s += a * noise(p); p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
fn skyCol(d: vec3f) -> vec3f {
  let h = clamp(d.y * 1.9 + 0.42, 0.0, 1.0);
  var c = mix(F.horizon.rgb, F.zenith.rgb, h * h * (3.0 - 2.0 * h));
  let s = max(dot(d, normalize(vec3f(-0.42, 0.12, -1.0))), 0.0);
  c += F.sunCol.rgb * F.sunCol.w * (0.10 * pow(s, 6.0) + 0.35 * pow(s, 60.0));
  return c;
}
`;

export const SKY = FRAME + /* wgsl */ `
struct V { @builtin(position) p: vec4f, @location(0) q: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { var o: V; let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0; o.p = vec4f(q, 1.0, 1.0); o.q = q; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let w = F.ivp * vec4f(v.q, 1.0, 1.0);
  let d = normalize(w.xyz / w.w - F.eye.xyz);
  var c = skyCol(d);
  let q = d.xy / -d.z; let H = F.eye.y;
  // stjerner
  let sg = q * 90.0 + vec2f(0.0, F.eye.y * 0.12); let si = floor(sg); let sr = hash21(si);
  let sp = length(fract(sg) - 0.5 - 0.3 * (vec2f(hash21(si + 7.0), hash21(si + 3.0)) - 0.5));
  c += vec3f(0.8, 0.9, 1.0) * step(0.93, sr) * smoothstep(0.09, 0.0, sp) * F.zenith.w * (0.6 + 0.4 * sin(F.eye.w * 2.0 + sr * 90.0)) * 1.6;
  // sola
  let sd = normalize(vec3f(-0.42, 0.12 - 0.10 * (1.0 - F.look.z), -1.0));
  let sa = distance(q, sd.xy / -sd.z);
  c += F.sunCol.rgb * F.sunCol.w * smoothstep(0.047, 0.041, sa) * 7.0;
  // nordlyset: forheng som bølger i dybden
  let au = smoothstep(184.0, 196.0, H) * smoothstep(222.0, 208.0, H);
  if (au > 0.0) { for (var i = 0; i < 3; i++) {
    let fi = f32(i); let x = q.x * (2.2 + fi * 0.8) + fi * 3.7; let t = F.eye.w * (0.05 + 0.02 * fi);
    let b = 0.10 - 0.13 * fi + 0.10 * sin(x * 1.7 + t * 5.0) + 0.05 * sin(x * 4.1 - t * 7.0) - 0.10; let y = q.y - b;
    let ray = 0.45 + 0.55 * noise(vec2f(x * 16.0 + sin(x * 3.0 + t * 9.0) * 1.5, t * 6.0)); let a = smoothstep(-0.012, 0.02, y) * exp(-max(y, 0.0) * (6.5 - fi)) * ray;
    c += mix(vec3f(0.10, 1.0, 0.52), vec3f(0.85, 0.18, 0.95), smoothstep(0.02, 0.30, y + 0.05 * fi)) * a * au * (0.62 - 0.13 * fi);
  } }
  // skylag med parallakse
  for (var i = 0; i < 3; i++) {
    let fi = f32(i); let dep = 1.0 + fi * 0.8;
    let p = vec2f(q.x * (6.5 - fi * 1.4) + F.eye.w * (0.012 + 0.006 * fi) + F.eye.x * 0.02 * dep + fi * 17.0, q.y * (13.0 - fi * 2.0) + F.eye.y * 0.05 * dep + fi * 5.0);
    let n = fbm(p + 0.7 * fbm(p * 0.6)); let e = fbm(p + vec2f(-0.35, 0.3));
    let m = smoothstep(0.56 - 0.10 * F.horizon.w, 0.80, n) * F.horizon.w * (0.55 - 0.08 * fi);
    let lit = clamp(0.5 + (n - e) * 2.6, 0.0, 1.0);
    c = mix(c, mix(F.fog.rgb * 0.75, F.horizon.rgb * 1.1 + F.sunCol.rgb * F.sunCol.w * 0.28, lit), m);
  }
  // Jorda: horisonten synker og krummer seg jo høyere du kommer. Under den ligger skydekket, kysten og byene
  let up = clamp((H - 92.0) / 165.0, 0.0, 1.0);
  if (up > 0.0) {
    let dip = 0.045 + 0.125 * up; let krum = 0.02 + 0.20 * up * up; let kant = -dip - krum * q.x * q.x; let y = kant - q.y; let natt = smoothstep(176.0, 214.0, H);
    let rom = smoothstep(150.0, 250.0, H);
    c += mix(F.horizon.rgb * 0.5, vec3f(0.16, 0.45, 1.0), rom) * exp(-abs(y) * mix(26.0, 55.0, rom)) * up * 1.25;
    c += vec3f(1.0, 0.62, 0.3) * exp(-abs(y) * 90.0) * exp(-pow((q.x + 0.35) * 2.2, 2.0)) * rom * 2.2;
    if (y > 0.0) {
      let z = 1.0 / (y + 0.035); let g = vec2f(q.x * z * 1.15 + F.eye.x * 0.012, z * 0.9 + H * 0.012) * (1.0 + 0.9 * up); let vis = smoothstep(0.0, 0.05, y);
      let land = smoothstep(0.47, 0.50, fbm(g * 0.33 + 4.0)); let grov = fbm(g * 1.3 + 11.0);
      var j = mix(mix(vec3f(0.035, 0.10, 0.17), vec3f(0.05, 0.10, 0.075) + 0.06 * grov, land), vec3f(0.006, 0.010, 0.024) + 0.006 * land, natt);
      j = mix(j * (0.5 + 1.2 * F.horizon.rgb), j, natt);
      // byer: klynger av lys med veier mellom
      let by = smoothstep(0.52, 0.80, fbm(g * 0.9 + 31.0)) * land; let cel = g * 15.0; let lp = length(fract(cel) - 0.5 - 0.5 * (vec2f(hash21(floor(cel)), hash21(floor(cel) + 5.0)) - 0.5)); let vei = smoothstep(0.045, 0.0, abs(fbm(g * 0.75 + 7.0) - 0.5)) * land;
      let fin = smoothstep(16.0, 6.0, z); j += vec3f(1.0, 0.62, 0.24) * (step(0.35, hash21(floor(cel) + 9.0)) * smoothstep(0.30, 0.05, lp) * by * 1.6 * fin + by * 0.10 + vei * 0.05) * mix(0.12, 1.0, natt);
      // skydekket under deg, med lys fra sola på den ene siden
      let sg2 = g * 0.8 + vec2f(F.eye.w * 0.006, 0.0); let n = fbm(sg2 + 0.6 * fbm(sg2 * 1.9)); let n2 = fbm(sg2 + vec2f(-0.12, 0.10) + 0.6 * fbm(sg2 * 1.9)); let dekke = smoothstep(mix(0.30, 0.52, rom), mix(0.55, 0.74, rom), n);
      let sl = clamp(0.5 + (n - n2) * 4.0, 0.0, 1.0); j = mix(j, mix(mix(F.fog.rgb * 0.62, F.horizon.rgb * 1.0 + F.sunCol.rgb * 0.16, sl), vec3f(0.035, 0.055, 0.11) * (0.5 + 1.1 * sl), natt), dekke * 0.92);
      j = mix(j, mix(F.horizon.rgb, vec3f(0.07, 0.20, 0.50), rom), exp(-y * mix(11.0, 20.0, rom)) * 0.85); c = mix(c, j, vis * smoothstep(0.0, 0.14, up));
    }
  }
  return vec4f(c, 1.0);
}`;

export const MESH = FRAME + /* wgsl */ `
struct Inst { m: mat4x4f, tint: vec4f, x: vec4f };   // x: glød, form, øyelokk, alfa
@group(0) @binding(1) var<storage, read> I: array<Inst>;
@group(0) @binding(2) var shadowT: texture_depth_2d;
@group(0) @binding(3) var shadowS: sampler_comparison;
@group(0) @binding(4) var textT: texture_2d<f32>;
@group(0) @binding(5) var linS: sampler;
struct A { @location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) u: vec4f, @builtin(instance_index) i: u32 };
struct V { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) n: vec3f, @location(2) c: vec3f, @location(3) u: vec4f, @location(4) @interpolate(flat) m: f32, @location(5) @interpolate(flat) x: vec4f, @location(6) l: vec3f };
@vertex fn vs(a: A) -> V {
  let k = I[a.i]; var o: V;
  let w = k.m * vec4f(a.p, 1.0);
  o.w = w.xyz; o.pos = F.vp * w; o.n = (k.m * vec4f(a.n, 0.0)).xyz; o.c = a.c.rgb * k.tint.rgb; o.u = a.u; o.m = a.c.w; o.x = k.x; o.l = a.p;
  return o;
}
@vertex fn vsShadow(a: A) -> @builtin(position) vec4f { return F.light * (I[a.i].m * vec4f(a.p, 1.0)); }

fn shadow(w: vec3f, n: vec3f) -> f32 {
  let q = F.light * vec4f(w + n * 0.05, 1.0); let uv = q.xy * vec2f(0.5, -0.5) + 0.5;
  var s = 0.0; let r = hash21(w.xy * 311.0) * 6.283; let c = cos(r); let k = sin(r);
  for (var i = 0; i < 10; i++) {
    let fi = f32(i); let a = fi * 2.4; let d = sqrt((fi + 0.5) / 10.0) * 0.0021;
    let o = vec2f(cos(a), sin(a)) * d;
    s += textureSampleCompareLevel(shadowT, shadowS, uv + vec2f(o.x * c - o.y * k, o.x * k + o.y * c), q.z - 0.0012);
  }
  let e = max(abs(q.x), abs(q.y));
  return mix(s / 10.0, 1.0, smoothstep(0.9, 1.0, e));
}

struct S { col: vec3f, rough: f32, metal: f32, h: f32, glow: vec3f };
fn surface(m: i32, uv: vec2f, w: vec3f, c: vec3f, sd: f32) -> S {
  var s: S; s.col = c; s.rough = 0.6; s.metal = 0.0; s.h = 0.0; s.glow = vec3f(0);
  let o = vec2f(sd * 13.7, sd * 5.3);
  switch m {
    case 1: { // tre
      let g = fbm(vec2f(uv.x * 0.9, uv.y * 11.0) + o); let r = fbm(vec2f(uv.x * 3.0, uv.y * 60.0) + o);
      s.col = c * (0.55 + 0.75 * g) * (0.82 + 0.36 * r); s.rough = 0.82; s.h = g * 0.02 + r * 0.008;
    }
    case 2: { // rust
      let n = fbm(w.xy * 2.3 + w.z * 1.7 + o); let f = fbm(w.xy * 14.0 + w.z * 9.0 + o);
      s.col = mix(c, vec3f(0.30, 0.085, 0.022), smoothstep(0.32, 0.66, n)) * (0.6 + 0.75 * f); s.rough = 0.62 + 0.3 * n; s.metal = 0.35 * (1.0 - n); s.h = f * 0.018 + n * 0.01;
    }
    case 3: { // murstein
      let b = vec2f(uv.x / 0.62, uv.y / 0.24); let row = floor(b.y); let q = vec2f(b.x + 0.5 * (row - 2.0 * floor(row / 2.0)), b.y);
      let id = floor(q); let f = fract(q); let e = min(min(f.x, 1.0 - f.x) * 0.62, min(f.y, 1.0 - f.y) * 0.24);
      let k = smoothstep(0.004, 0.02, e); let n = fbm(uv * 9.0 + o);
      s.col = mix(c * 0.35, c * (0.62 + 0.62 * hash21(id + sd)), k) * (0.65 + 0.7 * n); s.rough = 0.92; s.h = k * 0.022 + n * 0.012;
    }
    case 4: { // messing
      let n = fbm(w.xy * 3.0 + o); let br = noise(vec2f(w.x + w.y, w.y - w.x) * vec2f(3.0, 34.0));
      s.col = mix(c, vec3f(0.06, 0.13, 0.10), smoothstep(0.55, 0.85, n) * 0.7) * (0.85 + 0.2 * br); s.metal = 0.9; s.rough = 0.3 + 0.32 * n; s.h = br * 0.0015 + n * 0.004;
    }
    case 5: { // våt skifer
      let b = vec2f(uv.x / 0.5, uv.y / 0.34); let row = floor(b.y); let q = vec2f(b.x + 0.5 * (row - 2.0 * floor(row / 2.0)), b.y); let f = fract(q);
      let n = fbm(uv * 5.0 + o); s.col = c * (0.7 + 0.5 * hash21(floor(q))) * (0.8 + 0.4 * n);
      s.rough = 0.09 + 0.12 * n; s.metal = 0.1; s.h = f.y * 0.03 + smoothstep(0.0, 0.05, min(f.x, 1.0 - f.x)) * 0.01 + 0.004 * sin(w.x * 9.0 + n * 9.0 + F.eye.w * 3.0);
    }
    case 6: { let n = noise(w.xy * 40.0); s.col = c * (0.9 + 0.15 * n); s.rough = 0.42; s.h = n * 0.002; }
    case 7: { s.metal = 1.0; s.rough = 0.17; s.h = 0.0; }
    case 8: { s.glow = c; s.col = vec3f(0); s.rough = 1.0; }
    case 9: { let n = fbm(w.xy * 5.0 + w.z * 3.0 + o); s.col = c * (0.8 + 0.35 * n); s.rough = 1.0; s.h = n * 0.03; }
    case 10: { let n = fbm(w.xz * 1.3 + w.y); let f = fbm(w.xz * 9.0 + w.y * 7.0); s.col = c * (0.5 + 0.9 * n) * (0.7 + 0.6 * f); s.rough = 0.95 - 0.55 * smoothstep(0.52, 0.62, n); s.h = f * 0.03; }
    case 11: { s.rough = 0.06; s.metal = 0.0; }
    case 15: { // klumpen: modellkitt, som resten av kulissene er bygget for hånd. Matt og ren, med myke fingeravtrykk du bare ser i lyset
      let n = fbm(uv * 5.0 + 3.7); let f = fbm(uv * 26.0 + 1.3); let dyp = mix(vec3f(0.74, 0.64, 0.58), vec3f(0.60, 0.80, 0.70), step(c.r, c.g));
      s.col = c * mix(dyp, vec3f(1.05), smoothstep(-0.44, 0.30, uv.y)) * (0.96 + 0.08 * f); s.rough = 0.72; s.h = n * 0.013 + f * 0.0016; }
    case 14: { let n = fbm(w.xy * 0.9 + o); s.col = c * (0.7 + 0.6 * n); s.rough = 0.95; }
    default: { // malt, slitt stål
      let n = fbm(w.xy * 1.6 + w.z + o); let f = fbm(w.xy * 11.0 + o); let chip = smoothstep(0.66, 0.70, n * 0.72 + f * 0.36);
      s.col = mix(c * (0.86 + 0.25 * f), vec3f(0.10, 0.11, 0.12), chip); s.rough = 0.24 + 0.25 * f + chip * 0.3; s.metal = 0.15 + chip * 0.5; s.h = -chip * 0.012 + f * 0.002;
    }
  }
  return s;
}
fn ggx(n: vec3f, v: vec3f, l: vec3f, f0: vec3f, r: f32) -> vec3f {
  let h = normalize(v + l); let a = r * r; let a2 = a * a; let nh = max(dot(n, h), 0.0); let nl = max(dot(n, l), 0.0); let nv = max(dot(n, v), 0.05);
  let d = nh * nh * (a2 - 1.0) + 1.0; let k = (r + 1.0) * (r + 1.0) / 8.0;
  let g = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  return (f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0)) * (a2 / (3.14159 * d * d + 1e-5)) * g * 0.25;
}
fn envCol(d: vec3f, r: f32) -> vec3f {
  let up = d.y * 0.5 + 0.5;
  var c = mix(F.ambLow.rgb, F.amb.rgb, smoothstep(0.0, 1.0, up)) * 1.5;
  // en lys stripe gir metallet form, som et softbox i et studio
  c += F.sunCol.rgb * smoothstep(0.62 - r * 0.5, 0.95, dot(d, F.sunDir.xyz)) * 0.9;
  c += F.horizon.rgb * smoothstep(0.25 + r, 0.0, abs(d.y - 0.08)) * 0.7;
  return c;
}

@fragment fn fs(v: V, @builtin(front_facing) ff: bool) -> @location(0) vec4f {
  let mid = i32(v.m + 0.5);
  var n = normalize(v.n); let V0 = normalize(F.eye.xyz - v.w);
  if (dot(n, V0) < 0.0 && mid != 7) { n = -n; }
  let dxw = dpdx(v.w); let dyw = dpdy(v.w);
  let tx = textureSample(textT, linS, v.u.xy).r;
  var s = surface(mid, v.u.xy, v.w, v.c, v.u.z);
  // relieff fra høydefeltet
  let hx = dpdx(s.h); let hy = dpdy(s.h);
  let r1 = cross(dyw, n); let r2 = cross(n, dxw); let det = dot(dxw, r1);
  if (abs(det) > 1e-9) { let g = sign(det) * (hx * r1 + hy * r2); let gl = length(g) / abs(det); n = normalize(n - g / abs(det) * min(1.0, 1.1 / max(gl, 1e-4))); }
  var alpha = v.x.w;
  if (mid == 13) { if (tx * alpha < 0.03) { discard; } alpha *= tx; s.col = v.c; s.rough = 0.9; s.metal = 0.0; s.glow = v.c * v.u.w; }
  let f0 = mix(vec3f(0.04), s.col, s.metal); let alb = s.col * (1.0 - s.metal);
  var sh = shadow(v.w, normalize(v.n)); if (mid == 15) { sh = 0.25 + 0.75 * sh; }
  let nl = max(dot(n, F.sunDir.xyz), 0.0);
  var c = (alb / 3.14159 + ggx(n, V0, F.sunDir.xyz, f0, max(s.rough, 0.08))) * F.sunCol.rgb * nl * sh * 3.0;
  let hemi = mix(F.ambLow.rgb, F.amb.rgb, n.y * 0.5 + 0.5);
  c += alb * hemi;
  let R = reflect(-V0, n); let fr = f0 + (max(vec3f(1.0 - s.rough), f0) - f0) * pow(1.0 - max(dot(n, V0), 0.0), 5.0);
  c += envCol(R, s.rough) * fr * (0.35 + 0.65 * sh);
  for (var i = 0; i < i32(F.look.w); i++) {
    let L = F.lamps[i]; let q = L.p.xyz - v.w; let d = length(q); if (d > L.p.w) { continue; }
    let l = q / d; let at = pow(1.0 - pow(d / L.p.w, 4.0), 2.0) / (d * d * 0.22 + 1.0);
    let wrap = clamp((dot(n, l) + 0.18) / 1.18, 0.0, 1.0);
    c += (alb / 3.14159 * wrap + ggx(n, V0, l, f0, max(s.rough, 0.12)) * max(dot(n, l), 0.0)) * L.c.rgb * at * 3.0;
  }
  if (mid == 15) { let e = pow(1.0 - max(dot(n, V0), 0.0), 2.4); c += alb * hemi * 0.55 + alb * e * (0.5 + 0.5 * n.y) * (hemi * 1.3 + F.sunCol.rgb * 0.12); } // lyset synker litt inn og ligger mykt langs kanten
  c += s.glow + v.c * v.x.x;
  if (mid == 14 || mid == 11) { c += v.c * v.u.w; } else if (mid != 13 && mid != 8) { c += v.c * v.u.w; }
  if (mid == 8) { c = v.c * (1.0 + v.x.x + v.u.w); }
  // gjennomsiktig uten sortering: en boble er bare kanten sin, og spøkelset i opplæringen er tegnet i striper
  if (v.x.w < 0.9 && (mid == 11 || mid == 15)) { let rim = pow(1.0 - abs(dot(normalize(v.n), V0)), 2.0); if (rim < 0.3 && (mid == 11 || fract(v.w.y * 13.0 - F.eye.w * 0.9) < 0.6)) { discard; } c = v.c * (0.35 + 2.0 * rim); }
  // dis: dybde bak spillplanet + tyngre nær bakken
  let depth = max(0.0, -v.w.z - 1.6);
  var fg = 1.0 - exp(-depth * F.fog.w * (1.0 + 1.6 * exp(-max(v.w.y, 0.0) * 0.22)));
  if (mid == 8) { fg *= 0.4; }
  let rd = -V0; let fc = mix(F.fog.rgb, skyCol(rd), 0.45);
  return vec4f(mix(c, fc, fg), alpha);
}`;

export const PARTICLE_SIM = /* wgsl */ `
struct P { p: vec4f, v: vec4f, c: vec4f, k: vec4f };   // pos,liv | fart,alder | farge,str | type,-,-,-
struct U { cam: vec4f, t: vec4f, wind: vec4f, amb: vec4f, ambCol: vec4f };  // amb: type, andel, -, -
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read_write> q: array<P>;
fn h(n: f32) -> f32 { return fract(sin(n * 12.9898) * 43758.5453); }
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= arrayLength(&q)) { return; }
  var a = q[i]; let dt = u.t.y; let ambient = i < 3000u;
  a.v.w += dt;
  if (ambient) {
    let hw = u.cam.z * 0.62 + 2.0; let hh = u.cam.w * 0.62 + 2.0; let s = f32(i) * 1.37 + floor(u.t.x * 3.1) * 0.77;
    let on = f32(i) < u.amb.y * 3000.0;
    let d = a.p.xy - u.cam.xy;
    if (a.p.w <= a.v.w || abs(d.x) > hw * 1.6 || abs(d.y) > hh * 1.6 || a.k.x != u.amb.x) {
      let r = vec4f(h(s), h(s + 1.7), h(s + 3.1), h(s + 5.3));
      a.k = vec4f(u.amb.x, r.x, r.y, r.z);
      a.p = vec4f(u.cam.x + (r.x * 2.0 - 1.0) * hw * 1.3, u.cam.y + (r.y * 2.0 - 1.0) * hh * 1.3, -2.4 + r.z * 7.0, select(-1.0, 3.0 + 5.0 * r.w, on));
      a.v = vec4f(0.0); a.c = vec4f(u.ambCol.rgb, select(0.016 + 0.03 * r.w * r.w, 0.012, u.amb.x == 1.0));
      if (u.amb.x == 1.0) { a.v = vec4f(-2.5 + r.x, -17.0 - 6.0 * r.w, 0.0, 0.0); a.p.w = select(-1.0, 1.6, on); }
      if (u.amb.x == 2.0) { a.v = vec4f(u.wind.x * 0.2, 0.7 + r.x, 0.0, 0.0); }
    }
    if (u.amb.x != 1.0) {
      let w = vec2f(sin(a.p.y * 0.9 + u.t.x * 0.5 + a.k.y * 6.0), cos(a.p.x * 0.8 + u.t.x * 0.4 + a.k.z * 6.0)) * 0.22;
      let tgt = w + u.wind.xy * 0.75 + vec2f(0.0, select(-0.05, 0.5, u.amb.x == 2.0));
      a.v = vec4f(a.v.xy + (tgt - a.v.xy) * dt * 2.0, a.v.z, a.v.w);
    }
  } else if (a.p.w > a.v.w) {
    let ty = a.k.x;
    if (ty == 3.0) { a.v.y -= 16.0 * dt; }                                 // gnist
    else if (ty == 4.0) { a.v = vec4f(a.v.xyz * (1.0 - 2.6 * dt), a.v.w); a.v.y += 0.5 * dt; a.c.w += dt * 0.35; }  // støv
    else if (ty == 5.0) { a.v = vec4f(a.v.xyz * (1.0 - 2.2 * dt), a.v.w); a.v.x += sin(u.t.x * 3.0 + a.k.y * 20.0) * 3.0 * dt; a.v.y -= 1.6 * dt; } // dun
    a.v = vec4f(a.v.xy + u.wind.xy * dt * 0.8 * step(3.5, ty), a.v.zw);
  }
  a.p = vec4f(a.p.xyz + a.v.xyz * dt, a.p.w);
  q[i] = a;
}`;

export const PARTICLE = FRAME + /* wgsl */ `
struct P { p: vec4f, v: vec4f, c: vec4f, k: vec4f };
@group(0) @binding(1) var<storage, read> q: array<P>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) c: vec4f, @location(2) @interpolate(flat) k: f32 };
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let a = q[n]; var o: V; let c = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  if (a.p.w <= a.v.w) { o.pos = vec4f(0, 0, 2, 1); return o; }
  let t = a.v.w / a.p.w; let s = a.c.w; var d = c * s;
  let sp = length(a.v.xy);
  if (a.k.x == 1.0 || a.k.x == 3.0) { let e = a.v.xy / max(sp, 0.01); let l = s + sp * select(0.012, 0.022, a.k.x == 1.0); d = e * c.y * l + vec2f(-e.y, e.x) * c.x * s * 0.8; }
  if (a.k.x == 5.0) { let r = a.k.y * 6.0 + a.v.w * 2.0; let e = vec2f(cos(r), sin(r)); d = e * c.y * s * 2.4 + vec2f(-e.y, e.x) * c.x * s * 0.8; }
  o.pos = F.vp * vec4f(a.p.xyz + vec3f(d, 0.0), 1.0); o.uv = c; o.k = a.k.x;
  let fade = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.55, t);
  o.c = vec4f(a.c.rgb, select(fade, 1.0 - t, a.k.x >= 3.0));
  return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var a = smoothstep(1.0, 0.1, length(v.uv)) * v.c.a;
  if (v.k == 4.0) { a *= 0.32; return vec4f(v.c.rgb * a, a); }
  if (v.k == 5.0) { a = smoothstep(1.0, 0.8, length(v.uv)) * min(1.0, v.c.a * 2.0); return vec4f(v.c.rgb * a * (0.7 + 0.3 * abs(v.uv.x)), a); }
  if (v.k == 1.0) { a *= 0.35; }
  return vec4f(v.c.rgb * a, 0.0);
}`;

const FS = /* wgsl */ `
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { var o: V; let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); o.p = vec4f(q * 2.0 - 1.0, 0.0, 1.0); o.uv = vec2f(q.x, 1.0 - q.y); return o; }
`;

export const GLOW = FRAME + /* wgsl */ `
struct V { @builtin(position) p: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  var o: V; let c = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0; let L = F.lamps[n];
  o.p = F.vp * vec4f(L.p.xyz + vec3f(c * L.p.w * 0.55, 0.0), 1.0); o.q = c; o.c = L.c.rgb * L.c.w; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let r = length(v.q); let a = pow(max(0.0, 1.0 - r), 2.6); return vec4f(v.c * a * 0.085, 0.0); }`;

export const AO = FRAME + FS + /* wgsl */ `
@group(0) @binding(1) var dT: texture_depth_multisampled_2d;
fn at(p: vec2i) -> vec3f {
  let sz = vec2i(textureDimensions(dT)); let c = clamp(p, vec2i(0), sz - 1); let z = textureLoad(dT, c, 0);
  let w = F.ivp * vec4f((vec2f(c) + 0.5) / vec2f(sz) * vec2f(2, -2) + vec2f(-1, 1), z, 1.0); return w.xyz / w.w;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let sz = vec2f(textureDimensions(dT)); let c = vec2i(v.uv * sz);
  let p = at(c); let a = at(c + vec2i(2, 0)); let b = at(c - vec2i(2, 0)); let d = at(c + vec2i(0, 2)); let e = at(c - vec2i(0, 2));
  let dx = select(p - b, a - p, abs(a.z - p.z) < abs(b.z - p.z)); let dy = select(p - e, d - p, abs(d.z - p.z) < abs(e.z - p.z));
  let n = normalize(cross(dy, dx)); let dist = distance(F.eye.xyz, p);
  if (dist > 90.0) { return vec4f(1.0); }
  let R = 0.85; let px = R / dist * sz.y * 1.75; let r0 = hash21(vec2f(c)) * 6.283; var o = 0.0;
  for (var i = 0; i < 12; i++) {
    let f = (f32(i) + 0.5) / 12.0; let an = r0 + f32(i) * 2.39996; let q = at(c + vec2i(vec2f(cos(an), sin(an)) * f * px)) - p;
    let l2 = dot(q, q); o += max(0.0, dot(q, n) - 0.03) / (l2 + 0.05) * smoothstep(R * R * 1.6, 0.0, l2);
  }
  return vec4f(clamp(1.0 - o * 0.19, 0.0, 1.0));
}`;

export const BLUR = FS + /* wgsl */ `
@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler;
@fragment fn box(v: V) -> @location(0) vec4f {
  let d = 1.0 / vec2f(textureDimensions(t)); var c = vec4f(0);
  for (var x = -1; x <= 2; x++) { for (var y = -1; y <= 2; y++) { c += textureSampleLevel(t, s, v.uv + (vec2f(f32(x), f32(y)) - 0.5) * d, 0.0); } }
  return c / 16.0;
}
fn halve(uv: vec2f) -> vec4f {
  let d = 1.0 / vec2f(textureDimensions(t)); var c = textureSampleLevel(t, s, uv, 0.0) * 0.25;
  for (var i = 0; i < 4; i++) { let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0); c += textureSampleLevel(t, s, uv + o * d, 0.0) * 0.1875; }
  return min(c, vec4f(40.0));
}
@fragment fn down(v: V) -> @location(0) vec4f { return halve(v.uv); }
@fragment fn first(v: V) -> @location(0) vec4f { let c = halve(v.uv); let l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.75, 1.9, l); }
@fragment fn up(v: V) -> @location(0) vec4f {
  let d = 1.2 / vec2f(textureDimensions(t)); var c = textureSampleLevel(t, s, v.uv, 0.0) * 4.0;
  for (var i = 0; i < 4; i++) { let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0); c += textureSampleLevel(t, s, v.uv + o * d, 0.0); }
  for (var i = 0; i < 2; i++) { let o = f32(i) * 2.0 - 1.0; c += (textureSampleLevel(t, s, v.uv + vec2f(o * d.x, 0.0), 0.0) + textureSampleLevel(t, s, v.uv + vec2f(0.0, o * d.y), 0.0)) * 2.0; }
  return c / 16.0;
}`;

export const POST = FRAME + FS + /* wgsl */ `
@group(0) @binding(1) var hdr: texture_2d<f32>; @group(0) @binding(2) var bloom: texture_2d<f32>; @group(0) @binding(3) var ao: texture_2d<f32>; @group(0) @binding(4) var s: sampler;
fn aces(x: vec3f) -> vec3f {
  let a = mat3x3f(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * x;
  let b = a * (a + 0.0245786) - 0.000090537; let c = a * (0.983729 * a + 0.4329510) + 0.238081;
  return clamp(mat3x3f(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * (b / c), vec3f(0), vec3f(1));
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let q = v.uv - 0.5; let r2 = dot(q, q); let ca = q * r2 * 0.006;
  var c = vec3f(textureSampleLevel(hdr, s, v.uv + ca, 0.0).r, textureSampleLevel(hdr, s, v.uv, 0.0).g, textureSampleLevel(hdr, s, v.uv - ca, 0.0).b);
  c *= mix(vec3f(0.10, 0.09, 0.14), vec3f(1.0), textureSampleLevel(ao, s, v.uv, 0.0).r);
  c += textureSampleLevel(bloom, s, v.uv, 0.0).rgb * 0.16;
  c *= F.post.x * (1.0 - F.post.y * smoothstep(0.12, 0.62, r2));
  c = aces(c * 1.35); c = pow(c, vec3f(1.0 / 2.2));
  let l = dot(c, vec3f(0.3, 0.59, 0.11)); c = mix(vec3f(l), c, 1.10);
  c = mix(c, vec3f(1.0, 0.97, 0.90), F.post.z);
  c += (hash21(v.p.xy + fract(F.eye.w) * 517.0) - 0.5) * F.post.w;
  return vec4f(c, 1.0);
}`;
