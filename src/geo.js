// Geometri fra bånn: alt i verden bygges her, ingen modellfiler.
// Hjørne: pos(3) normal(3) farge(3) materiale(1) u v frø glød(4) = 14 float

export const STRIDE = 14;

// Materialnumre delt med shaderen
export const M = { MALT: 0, TRE: 1, RUST: 2, MUR: 3, MESSING: 4, SKIFER: 5, GUMMI: 6, STAL: 7, LYS: 8, MYK: 9, JORD: 10, GLASS: 11, TEKST: 13, KULISSE: 14, GELE: 15 };

export const hex = (h) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2);
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Geo {
  constructor() { this.v = []; this.i = []; this.seed = 0; this.glow = 0; }
  get n() { return this.v.length / STRIDE; }
  vert(p, n, c, m, u = 0, w = 0) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m, u, w, this.seed, this.glow); return this.n - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }

  quad(a, b, c, d, col, m, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], n) {
    n = n || norm(cross(sub(b, a), sub(d, a)));
    const k = [a, b, c, d].map((p, i) => this.vert(p, n, col, m, uv[i][0], uv[i][1]));
    this.tri(k[0], k[1], k[2]); this.tri(k[0], k[2], k[3]);
  }

  // Konvekst polygon (mot klokka) trukket ut i z, med skråkant foran
  prism(vs, z0, z1, col, m, o = {}) {
    const n = vs.length, bev = o.bevel ?? 0.05;
    let cx = 0, cy = 0, L = 0, ax = [1, 0];
    for (const v of vs) { cx += v[0] / n; cy += v[1] / n; }
    vs.forEach((v, i) => { const w = vs[(i + 1) % n], l = Math.hypot(w[0] - v[0], w[1] - v[1]); if (l > L) { L = l; ax = [(w[0] - v[0]) / l, (w[1] - v[1]) / l]; } });
    const uv = (x, y) => [(x - cx) * ax[0] + (y - cy) * ax[1], -(x - cx) * ax[1] + (y - cy) * ax[0]];
    const en = vs.map((v, i) => { const w = vs[(i + 1) % n], l = Math.hypot(w[0] - v[0], w[1] - v[1]) || 1; return [(w[1] - v[1]) / l, -(w[0] - v[0]) / l]; });
    const inset = vs.map((v, i) => { const a = en[(i + n - 1) % n], b = en[i], k = bev / (1 + a[0] * b[0] + a[1] * b[1] + 1e-6); return [v[0] - (a[0] + b[0]) * k, v[1] - (a[1] + b[1]) * k]; });
    const f = inset.map((v) => this.vert([v[0], v[1], z1], [0, 0, 1], col, m, ...uv(v[0], v[1])));
    for (let i = 1; i < n - 1; i++) this.tri(f[0], f[i], f[i + 1]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, e = en[i], l0 = uv(...vs[i])[0], l1 = uv(...vs[j])[0];
      const along = Math.abs(e[0] * ax[1] - e[1] * ax[0]) > 0.7;
      const ua = along ? l0 : 0, ub = along ? l1 : Math.hypot(vs[j][0] - vs[i][0], vs[j][1] - vs[i][1]);
      const bn = norm([e[0], e[1], 1]);
      this.quad([vs[i][0], vs[i][1], z1 - bev], [vs[j][0], vs[j][1], z1 - bev], [inset[j][0], inset[j][1], z1], [inset[i][0], inset[i][1], z1], col, m, [uv(...vs[i]), uv(...vs[j]), uv(...inset[j]), uv(...inset[i])], bn);
      this.quad([vs[i][0], vs[i][1], z0], [vs[j][0], vs[j][1], z0], [vs[j][0], vs[j][1], z1 - bev], [vs[i][0], vs[i][1], z1 - bev], col, m, [[ua, z0], [ub, z0], [ub, z1], [ua, z1]], [e[0], e[1], 0]);
    }
  }

  box(cx, cy, cz, w, h, d, col, m, o = {}) {
    const r = ((o.rot || 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    this.prism([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => [cx + a * c - b * s, cy + a * s + b * c]), cz - d / 2, cz + d / 2, col, m, o);
  }

  // Rør langs en polylinje
  tube(pts, rad, col, m, o = {}) {
    const sides = o.sides || 8, n = pts.length;
    let up = o.up || [0, 0, 1];
    const rings = [];
    let dist = 0;
    for (let i = 0; i < n; i++) {
      const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      let s = cross(t, up);
      if (Math.hypot(...s) < 1e-3) s = cross(t, [1, 0, 0]);
      s = norm(s); const u = cross(s, t); up = u;
      if (i) dist += Math.hypot(...sub(pts[i], pts[i - 1]));
      const r = typeof rad === 'function' ? rad(i / (n - 1)) : rad;
      const ring = [];
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
        const nn = [s[0] * c + u[0] * q, s[1] * c + u[1] * q, s[2] * c + u[2] * q];
        ring.push(this.vert([pts[i][0] + nn[0] * r, pts[i][1] + nn[1] * r, pts[i][2] + nn[2] * r], nn, col, m, dist, a * r));
      }
      rings.push(ring);
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      this.tri(a, d, c); this.tri(a, c, b);
    }
    if (o.caps !== false) for (const [i, sg] of [[0, -1], [n - 1, 1]]) {
      const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])).map((x) => x * sg);
      const c = this.vert(pts[i], t, col, m);
      const ring = rings[i].map((k) => { const q = k * STRIDE; return this.vert([this.v[q], this.v[q + 1], this.v[q + 2]], t, col, m); });
      for (let k = 0; k < sides; k++) sg > 0 ? this.tri(c, ring[k + 1], ring[k]) : this.tri(c, ring[k], ring[k + 1]);
    }
  }

  cyl(a, b, r, col, m, o) { this.tube([a, b], r, col, m, { sides: 14, ...o }); }

  sphere(x, y, z, r, col, m, o = {}) {
    const A = o.a || 16, B = o.b || 10, sx = o.sx || 1, sy = o.sy || 1, sz = o.sz || 1, base = this.n;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const th = (j / B) * Math.PI, ph = (i / A) * Math.PI * 2;
      const n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
      this.vert([x + n[0] * r * sx, y + n[1] * r * sy, z + n[2] * r * sz], norm([n[0] / sx, n[1] / sy, n[2] / sz]), col, m, ph * r, th * r);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const a = base + j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1;
      this.tri(a, b, d); this.tri(a, d, c);
    }
  }

  torus(x, y, z, R, r, col, m, o = {}) {
    const n = o.n || 32, k = o.k || 10, base = this.n;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
      const a = (i / n) * Math.PI * 2, b = (j / k) * Math.PI * 2;
      const nn = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
      this.vert([x + Math.cos(a) * R + nn[0] * r, y + Math.sin(a) * R + nn[1] * r, z + nn[2] * r * (o.sz || 1)], nn, col, m, a * R, b * r);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const a = base + i * (k + 1) + j, b = a + k + 1;
      this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1);
    }
  }

  // Tannhjul rundt origo
  gear(r, teeth, th, tw, z0, z1, col, m, o = {}) {
    const out = [], hole = r * 0.74;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2, w0 = tw / 2 / r, w1 = (tw * 0.36) / (r + th), nx = Math.PI / teeth;
      out.push([r, a - w0], [r + th, a - w1], [r + th, a + w1], [r, a + w0], [r, a + nx]);
    }
    const pt = (q) => [Math.cos(q[1]) * q[0], Math.sin(q[1]) * q[0]], n = out.length;
    for (let i = 0; i < n; i++) {
      const a = pt(out[i]), b = pt(out[(i + 1) % n]), ha = pt([hole, out[i][1]]), hb = pt([hole, out[(i + 1) % n][1]]);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0];
      this.quad([...ha, z1], [...a, z1], [...b, z1], [...hb, z1], col, m, [ha, a, b, hb], [0, 0, 1]);
      this.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, m, [[0, 0], [l, 0], [l, 1], [0, 1]], e);
      const hi = [-ha[0] / hole, -ha[1] / hole, 0];
      this.quad([...hb, z0], [...ha, z0], [...ha, z1], [...hb, z1], col, m, undefined, hi);
    }
    const sp = o.spokes || 5;
    for (let i = 0; i < sp; i++) {
      const a = (i / sp) * 360, c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
      this.box(c * hole * 0.55, s * hole * 0.55, (z0 + z1) / 2, hole * 0.95, r * 0.13, (z1 - z0) * 0.7, col, m, { rot: a });
    }
    this.cyl([0, 0, z0], [0, 0, z1 + 0.12], r * 0.24, col, m);
    this.cyl([0, 0, z0], [0, 0, z1 + 0.2], r * 0.1, mix(col, [0.02, 0.02, 0.02], 0.6), M.STAL);
    const back = mix(col, [0.02, 0.03, 0.035], 0.86);
    this.cyl([0, 0, z0 - 0.05], [0, 0, z0 + 0.06], hole + 0.02, back, M.RUST, { sides: 40 });
  }

  append(g, m) {
    const base = this.n;
    for (let q = 0; q < g.v.length; q += STRIDE) {
      const p = g.v.slice(q, q + STRIDE);
      if (m) { const [x, y, z] = p, [a, b, c] = p.slice(3); const t = (X, Y, Z, w) => [0, 1, 2].map((i) => m[i] * X + m[4 + i] * Y + m[8 + i] * Z + m[12 + i] * w); const P = t(x, y, z, 1), N = norm(t(a, b, c, 0)); p.splice(0, 6, ...P, ...N); }
      for (const f of p) this.v.push(f);
    }
    for (const k of g.i) this.i.push(k + base);
  }
}

export function mat(x, y, z, rz = 0, sx = 1, sy = sx, sz = sx, ry = 0) {
  const c = Math.cos(rz), s = Math.sin(rz), cy = Math.cos(ry), sy2 = Math.sin(ry);
  // T * Rz * Ry * S
  return [c * cy * sx, s * cy * sx, -sy2 * sx, 0, -s * sy, c * sy, 0, 0, c * sy2 * sz, s * sy2 * sz, cy * sz, 0, x, y, z, 1];
}
