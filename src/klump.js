// Klumpen: en myk ring av punkter rundt fysikkula, gjort om til et rundt skall hvert bilde.
// Formen den vil ha kommer fra sim.vis, men punktene har treghet, dyttes ut av terrenget og svinger etter.
// Figuren er med vilje enkel: én klump modellkitt, to øyne, en munn og en fjær. Alt uttrykk ligger i bevegelsen.
import { Geo, M, mix, hex, mat } from './geo.js';
const N = 80, LAT = 20, R = 0.45, HALV = 0.35, TAU = Math.PI * 2, UP = Math.PI / 2;
const MOSE = hex(0xaecb35), BABY = hex(0xdcf48f), HOT = hex(0xd9803a), GOLD = hex(0xe3a02c), MORK = [0.018, 0.02, 0.022];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot, ease = (k) => k * k * (3 - 2 * k);

export class Klump {
  constructor() { this.geo = new Geo(); this.gold = false; this.splats = []; this.reset(); }
  reset() {
    this.F = null; this.q = []; this.c = [0, 0]; this.mid = [0, 0]; this.drops = []; this.strands = [];
    this.m2 = this.v2 = this.m3 = this.v3 = 0; this.p2 = this.p3 = 0; this.rip = 0; this.tail = 0; this.t = 0; this.squint = 0; this.joy = 0; this.crawled = 0;
    this.tuft = { a: UP, v: 0 }; this.mouth = { w: 0.08, o: 0, s: 0.6 }; this.gaze = [0, 0]; this.glance = [0, 0, 0]; this.blink = 2; this.open = 1; this.wide = 1;
    this.trail = 0; this.path = []; this.big = 1; this.wing = 0; this.flap = 0; this.roll = 0; this.spin = null; this.arm = null; this.crown = UP - 0.1; this.par = 0; this.parv = 0; this.lean = 0; this.leanv = 0; this.inv = 0; this.skjerm = false; this.wet = false; this.sz = 1; this.szv = 0; this.cup = 0; this.cupv = 0; this.cupA = 0; this.cupAv = 0; this.cupH = 0.7; this.cupF = 0;
    this.rest = null; this.baby = 0; this.ox = this.oy = 0; this.del = null; this.smelt = null; this.nope = 0; this.fj = 0; this.halen = []; this.topp = [0, 0]; this.lys = 0; this.biter = []; this.dam = 0; this.damT = 0;
  }

  // --- Halve deg ------------------------------------------------------------------------------
  // Deling: du klemmes flat, babyen spretter opp av resten, halsen strekkes og ryker
  dele() { this.del = { t: 0, snap: false }; this.v2 -= 5; this.p2 = UP; this.rip = 1; }
  // Hel igjen: halvparten treffer fra vinkel a, går inn i kroppen, og du sveller forbi full størrelse før du faller til ro
  hel(a) { this.smelt = { t: 0, a }; this.szv += 5; this.v2 -= 8; this.p2 = a; this.v3 += 6; this.p3 = a; this.rip = 1.2; this.lys = 1; this.joy = 1.1; this.halen.length = 0; for (let i = 0; i < 12; i++) { const b = a + (Math.random() - 0.5) * 2.6, v = 2 + Math.random() * 4; this.drip(this.mid[0] + Math.cos(b) * 0.35, this.mid[1] + Math.sin(b) * 0.35, Math.cos(b) * v, Math.sin(b) * v + 1, 0.025 + Math.random() * 0.04); } }
  // Rett inn i halv tilstand, uten å spille av delingen (etter et klipp)
  somHalv(sim) { this.reset(); this.sim = sim; this.baby = this.fj = 1; this.sz = 0.68; sim.vk = 0.68; sim.shape(); if (sim.half) { this.sleep = { H: sim.half, t: 3 }; this.topp = [sim.half.x, sim.half.y + 0.2]; } }
  // Det klarer du ikke når du er halv: den tar i, og ingenting skjer
  nei(k = 1) { this.nope = 1; this.nopeK = k; this.v2 += 6 * k; this.p2 = UP; this.squint = 0.22 * k; }
  halv(sim, T) {
    const H = sim.half, ute = H?.st === 'ute', k = (r) => 1 - Math.exp(-T * r), D = this.del; let lift = 0;
    if (ute && sim.grip?.kind === 'surf') { const d = hyp(sim.p.x - H.x, sim.p.y - H.y); if (d < 0.7) lift = 0.33 * ease(1 - d / 0.7); } // babyen sitter oppå den som sover, til den kryper ned
    if (D) { D.t += T; const u = clamp((D.t - 0.1) / 0.46, 0, 1); lift += 0.8 * Math.sin(u * Math.PI) - (D.t < 0.1 ? 0.12 : 0); if (!D.snap && D.t > 0.33) { D.snap = true; this.klikk = true; for (let i = 0; i < 9; i++) { const a = Math.random() * TAU; this.drip(this.mid[0], this.mid[1] - 0.35, Math.cos(a) * 2.4, Math.sin(a) * 2 + 1, 0.02 + Math.random() * 0.035); } } if (D.t > 0.75 || !ute) this.del = null; }
    this.nope = Math.max(0, this.nope - T * 1.7); const n = this.nope, X = lift * sim.n[0] + n * n * 0.075 * (this.nopeK ?? 1) * Math.sin(this.t * 52), Y = lift * sim.n[1] + 0.13 * (this.nopeK ?? 1) * Math.sin(clamp((1 - n) * 3, 0, 1) * Math.PI) * (n > 0 ? 1 : 0);
    this.ox += (X - this.ox) * k(n ? 60 : 24); this.oy += (Y - this.oy) * k(24);
    this.baby += ((H && (!D || D.t > 0.2) ? 1 : 0) - this.baby) * k(H ? 13 : 20); this.fj = clamp(this.fj + (H && (!D || D.t > 0.28) ? T / 0.36 : -T / 0.26), 0, 1); this.lys *= Math.exp(-T * 5.5);
    if (this.smelt && (this.smelt.t += T) > 0.42) this.smelt = null;
    if (H?.st === 'hjem') { // halvparten på vei: en komet med øyne, i en liten bue
      const u = clamp(H.t / H.T, 0, 1), dx = this.mid[0] - H.fx, dy = this.mid[1] - H.fy, l = hyp(dx, dy) || 1, e = u * u * (3 - 2 * u), b = Math.sin(u * Math.PI) * Math.min(1.1, 0.15 + l * 0.1) * (dx < 0 ? -1 : 1), x = H.fx + dx * e - (dy / l) * b, y = H.fy + dy * e + (dx / l) * b;
      if (!this.halen.length) for (let i = 0; i < 3; i++) this.halen.push([H.fx + (i - 2) * 0.004, H.fy]); const L = this.halen.at(-1); if (hyp(x - L[0], y - L[1]) > 0.02) this.halen.push([x, y]); if (this.halen.length > 13) this.halen.shift(); this.kom = { x, y, u, a: Math.atan2(y - L[1], x - L[0]) || 0 };
      if (Math.random() < T * 45) this.drip(x, y, (Math.random() - 0.5) * 1.5, (Math.random() - 0.3) * 1.5, 0.018 + Math.random() * 0.025);
    } else { this.kom = null; if (ute) this.halen.length = 0; }
    if (H) this.topp = this.kom ? [this.kom.x, this.kom.y + 0.14] : [H.x + H.nx * 0.2, H.y + H.ny * 0.2];
  }
  // Det som binder de to sammen: halsen når du deles, kometen på vei hjem, og bulen der den går inn
  bro(sim, col, z) {
    const H = sim?.half, D = this.del, S = this.smelt, [mx, my] = this.mid;
    if (D && !D.snap && D.t > 0.08 && H) { const u = clamp((D.t - 0.08) / 0.25, 0, 1), n = 14, P = [], Q = []; for (let i = 0; i <= n; i++) { const k = i / n, e = Math.abs(2 * k - 1); P.push([H.x + (mx - H.x) * k + 0.03 * Math.sin(k * 9 + this.t * 40) * u, H.y - 0.08 + (my - H.y + 0.08) * k + i * 1e-3]); Q.push(0.05 + 0.2 * (1 - u) + (0.16 - 0.04 * u) * e ** 2.2); } this.sweep(P, Q, mix(col, MOSE, 0.5), z); }
    if (this.kom && this.halen.length > 2) { const P = [...this.halen], n = P.length, a = this.kom.a; for (let i = 1; i <= 4; i++) P.push([this.kom.x + Math.cos(a) * 0.05 * i, this.kom.y + Math.sin(a) * 0.05 * i]); this.sweep(P, P.map((_, i) => (i < n ? 0.02 + 0.185 * (i / (n - 1)) ** 1.6 : 0.205 * Math.sqrt(Math.max(0, 1 - ((i - n + 1) / 4) ** 2)))), this.gold ? GOLD : MOSE, z + 0.12); }
    if (S) { const u = S.t / 0.42, e = (1 - u) ** 1.5, c = Math.cos(S.a), s = Math.sin(S.a), R0 = this.edge(S.a), n = 10, P = [], Q = []; for (let i = 0; i <= n; i++) { const k = i / n; P.push([mx + c * (0.05 + k * (R0 + 0.34 * e)), my + s * (0.05 + k * (R0 + 0.34 * e))]); Q.push((0.26 - 0.06 * k) * (0.35 + 0.65 * e) * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.55) / 0.45) ** 2))); } this.sweep(P, Q, col, z); }
  }

  // I knas: biter til alle kanter, øynene hver sin vei, fjæra til værs
  knus(e) {
    this.biter = []; const n = Math.round(7 + 6 * e.f); this.damT = 0; this.spin = null; this.roll = 0;
    for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, v = 2.2 + Math.random() * (3 + 3 * e.f); this.biter.push({ x: e.x + sd * 0.2, y: e.y + 0.05, vx: sd * v, vy: 3 + Math.random() * (4 + 3 * e.f), r: 0.07 + Math.random() * 0.07, z: Math.random() * 0.5 - 0.1, i, n, u: 0 }); }
    for (let i = 0; i < 5; i++) this.splat(e.x + (Math.random() - 0.5) * 1.5, e.y - 0.26, e.nx, e.ny, 0.1 + Math.random() * 0.16, 30);
  }
  // Bitene spretter, blir liggende og skjelve, og hopper hjem én etter én
  samle(sim, T) {
    const S = sim.knust; this.dam += ((S && S.T - S.t > 0.5 ? 1 : 0) - this.dam) * (1 - Math.exp(-T * (S ? 22 : 16))); if (!S && !this.biter.length) return; this.damT += T; const igjen = S ? S.T - S.t : 0;
    for (const b of this.biter) {
      if (igjen < 0.95 - 0.4 * (b.i / b.n)) { if (!b.u) { b.fx = b.x; b.fy = b.y; } b.u += T / 0.32; const u = Math.min(1, b.u), k = u * u * (3 - 2 * u); b.x = b.fx + (this.mid[0] - b.fx) * k; b.y = b.fy + (this.mid[1] - b.fy) * k + Math.sin(u * Math.PI) * 0.55; b.ro = false; if (u >= 1) { b.dead = true; this.v2 -= 1.6; this.p2 = Math.atan2(0.4, b.fx - this.mid[0]); this.plopp = (this.plopp || 0) + 1; } }
      else if (!b.ro) { b.vy -= 20 * T; b.x += b.vx * T; b.y += b.vy * T; sim.push(b, b.r * 0.45, (s, nx, ny, d) => { b.x += nx * d; b.y += ny * d; const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return; b.vx = (b.vx - nx * vn * 1.32) * 0.55; b.vy = (b.vy - ny * vn * 1.32) * (ny > 0.5 ? 1 : 0.55); if (ny > 0.5 && vn > -1.6) { b.ro = true; b.vx = b.vy = 0; } }); }
    }
    this.biter = this.biter.filter((b) => !b.dead && hyp(b.x - this.mid[0], b.y - this.mid[1]) < 14);
  }

  // Et støt: svingninger i kroppen, sprut langs flaten
  hit(v, nx, ny, o = {}) {
    const k = clamp(v / 20, 0.08, 1); this.v2 -= 9 * k; this.p2 = Math.atan2(ny, nx); this.v3 += 7 * k; this.p3 = this.p2 + 0.5; this.rip = Math.max(this.rip, k);
    const n = Math.round((o.n ?? 16) * k * k + (v > 6 ? 3 : 0)); for (let i = 0; i < n; i++) { const s = Math.random() < 0.5 ? -1 : 1, a = 0.25 + Math.random() * 0.9, f = (2 + Math.random() * 6) * (0.4 + k); this.drip(this.c[0] - nx * 0.25, this.c[1] - ny * 0.25, (-ny * s * Math.cos(a) + nx * Math.sin(a)) * f, (nx * s * Math.cos(a) + ny * Math.sin(a)) * f, 0.03 + Math.random() * 0.055 * (0.6 + k)); }
  }
  drip(x, y, vx, vy, r) { if (this.drops.length < 70) this.drops.push({ x, y, vx, vy, r, t: 0 }); }
  splat(x, y, nx, ny, r, life = 14) { this.splats.push({ x, y, a: Math.atan2(ny, nx) - Math.PI / 2, wall: ny < 0.4, r, t: 0, life: life * (0.7 + Math.random() * 0.6) }); if (this.splats.length > 150) this.splats.shift(); }
  // Seige tråder fra flaten du forlot
  strand(x, y, nx, ny, k) { for (const o of [-0.17, 0.02, 0.19]) this.strands.push({ x: x - nx * 0.24 - ny * o, y: y - ny * 0.24 + nx * o, max: (0.9 + Math.random() * 0.8) * (0.6 + 0.6 * k), r: 0.05 + Math.random() * 0.05 }); }

  // Salto: ansiktet ruller rundt i kroppen
  flip(dir, turns = 1, sec = 0.45) { this.spin = { from: this.roll % TAU, to: -dir * TAU * turns, t: 0, sec }; }

  // Kroppen er en radius i hver retning. Da kan den bukte, sige og skvulpe, men aldri krølle seg inn i seg selv
  update(sim, dt) {
    this.halv(sim, Math.min(dt, 1 / 30)); this.samle(sim, Math.min(dt, 1 / 30)); const v = { ...sim.vis, x: sim.vis.x + this.ox, y: sim.vis.y + this.oy }, q = this.q, px = sim.p.vx, py = sim.p.vy, sp = hyp(px, py), air = !sim.grip && !sim.sling && !sim.feather && !sim.pipe;
    if (!q.length || hyp(this.c[0] - v.x, this.c[1] - v.y) > 3) { q.length = 0; for (let i = 0; i < N; i++) { const a = (i / N) * TAU; q.push({ r: R, v: 0, c: Math.cos(a), s: Math.sin(a), x: v.x + Math.cos(a) * R, y: v.y + Math.sin(a) * R }); } this.strands.length = 0; this.mid = [v.x, v.y]; this.pv = [px, py]; }
    const T = Math.min(dt, 1 / 30); if (T <= 0) return;
    const steps = 4, h = T / steps; this.t += T;
    this.tail += ((air ? clamp((sp - 3) / 15, 0, 1) : 0) - this.tail) * Math.min(1, T * 12);
    const ax = clamp((px - this.pv[0]) / T, -500, 500), ay = clamp((py - this.pv[1]) / T, -500, 500); this.pv = [px, py]; // rykk i farten blir skvulp
    const st = v.s, th = 1 / Math.sqrt(Math.max(0.3, st)), base = sim.grip && sim.grip.kind === 'surf' ? 1 : 0, mv = Math.sign(sim.moving || 0), lad = sim.charging && !sim.sling ? 0.25 + 0.75 * sim.charge : 0, rull = base && sim.rt && sim.moving ? clamp((sim.rull || 0) * 2.5, 0, 1) : 0, tear = Math.max(this.tail * 0.7, v.drop * 0.7);
    this.fase = (this.fase || 0) + T * (7 + 13 * (this.lade || 0)); this.lade = (this.lade || 0) + (lad - (this.lade || 0)) * Math.min(1, T * 9); this.ball = (this.ball || 0) + (rull - (this.ball || 0)) * Math.min(1, T * 10); const flat = 1 - this.ball;
    for (let k = 0; k < steps; k++) {
      this.v2 += (-this.m2 * 900 - this.v2 * 6.5) * h; this.m2 = clamp(this.m2 + this.v2 * h, -0.09, 0.09); this.v3 += (-this.m3 * 1900 - this.v3 * 8) * h; this.m3 = clamp(this.m3 + this.v3 * h, -0.035, 0.035);
      let area = 0; for (const p of q) area += (p.r * p.r) / N; const Q = R * this.sz, press = clamp(1 - area / (Q * Q), -0.4, 0.7);
      for (let i = 0; i < N; i++) {
        const p = q[i], an = (i / N) * TAU, a = an - v.ang, c = Math.cos(a), s = Math.sin(a), back = Math.max(0, -c);
        let g = 1 / Math.sqrt((c / st) ** 2 + (s / th) ** 2);
        g *= 1 + tear * (0.5 * back ** 9 - 0.3 * back ** 1.5 * (1 - back ** 9)); // dråpe med hale
        if (base) { const e = Math.abs(Math.atan2(s, c)) - 1.95; g *= 1 + 0.13 * flat * Math.exp(-e * e * 7); } // siger ut nederst
        g *= 1 + press * 0.45 + this.m2 * Math.cos(2 * (an - this.p2)) + this.m3 * Math.cos(3 * (an - this.p3));
        if (this.dam > 0.02) g *= 1 + this.dam * (0.13 * Math.sin(5 * an + 1.3) * Math.abs(p.c) + 0.05 * Math.sin(9 * an + this.t * 3)); if (this.lade > 0.01) { const d = Math.abs(Math.atan2(Math.sin(an - sim.ang), Math.cos(an - sim.ang))), L = this.lade; g *= 1 + 0.11 * L * Math.exp(-d * d * 1.7) + (0.008 + 0.016 * L) * Math.sin(4.5 * d + this.fase) * (1 - Math.exp(-d * 2.4)); } // bølger løper opp langs kroppen og presser fram en tut der hoppet skal ut
        if (mv) g += 0.05 * flat * Math.sin(3 * a + this.t * 15 * mv) * Math.max(0, c + 0.4); 
        const l = q[(i + N - 1) % N].r, r = q[(i + 1) % N].r;
        p.v += ((g * Q - p.r) * 4200 + ((l + r) / 2 - p.r) * 2600 - p.v * 62 - (ax * p.c + ay * p.s) * 0.03) * h; const lo = g * Q * 0.74, hi = g * Q * 1.3; p.r += p.v * h; if (p.r < lo) { p.r = lo; p.v *= 0.5; } else if (p.r > hi) { p.r = hi; p.v *= 0.5; }
      }
    }
    for (let z = 0; z < 2; z++) for (const p of q) { // legger seg mot det den ligger på
      p.x = v.x + p.c * p.r; p.y = v.y + p.s * p.r; if (sim.feather || sim.pipe) continue;
      sim.push(p, 0.012, (s, nx, ny, depth) => { const into = -(p.c * nx + p.s * ny); if (into > 0.12) { p.r = Math.max(0.1, p.r - depth / into); if (p.v > 0) p.v = 0; } });
      p.x = v.x + p.c * p.r; p.y = v.y + p.s * p.r;
    }
    for (const dir of [1, -1]) for (let i = 0; i < 2 * N; i++) { const p = q[(((dir * i) % N) + N) % N], o = q[(((dir * (i - 1)) % N) + N) % N], mx = o.r * 1.12; if (p.r > mx) { p.r = mx; if (p.v > 0) p.v = 0; p.x = v.x + p.c * p.r; p.y = v.y + p.s * p.r; } } // et hjørne skal ikke gi en pigg
    this.c = [v.x, v.y]; this.mid = [v.x, v.y]; const [cx, cy] = this.mid;
    this.rip *= Math.exp(-T * 4.5); this.squint = Math.max(0, this.squint - T); this.joy = Math.max(0, this.joy - T);
    let hh = 0, hw = 0; for (const p of q) { hh = Math.max(hh, Math.abs(p.y - cy)); hw = Math.max(hw, Math.abs(p.x - cx)); } this.hh = hh; this.hw = hw;
    this.sim = sim; if (sim.half) { this.sleep = this.sleep?.H === sim.half ? this.sleep : { H: sim.half, t: 0 }; this.sleep.t += T; } else this.sleep = null; this.goo(sim, T); this.face(sim, T); this.split(sim, T); this.shield(sim, T); this.chute(sim, T);
    // sporet etter et skikkelig skudd
    this.trail = air ? Math.max(0, this.trail - T * 0.55) : 0; this.path.push([v.x, v.y]); if (this.path.length > 15) this.path.shift(); if (!this.trail) this.path.length = 0;
  }

  goo(sim, T) {
    const p = sim.p;
    for (const d of this.drops) {
      d.t += T; d.vy -= 18 * T; d.x += d.vx * T; d.y += d.vy * T;
      if (d.t > 0.05) sim.push(d, d.r * 0.6, (s, nx, ny) => { if (d.dead) return; d.dead = true; if (!s.motion && s.mat !== 'gummi') this.splat(d.x, d.y, nx, ny, d.r * 1.25); });
    }
    this.drops = this.drops.filter((d) => !d.dead && d.t < 2.5);
    for (const s of this.splats) { s.t += T; if (s.wall) s.y -= 0.07 * T; } this.splats = this.splats.filter((s) => s.t < s.life);
    for (const s of this.strands) { s.d = hyp(this.c[0] - s.x, this.c[1] - s.y); if (s.d > s.max + 0.4) { s.dead = true; for (let i = 0; i < 2; i++) { const k = 0.3 + Math.random() * 0.4; this.drip(s.x + (this.c[0] - s.x) * k, s.y + (this.c[1] - s.y) * k, p.vx * 0.25, p.vy * 0.25, 0.025 + s.r * 0.4); } } } this.strands = this.strands.filter((s) => !s.dead && !sim.grip && !sim.sling);
    if (sim.moving && sim.grip?.kind === 'surf') { this.crawled += Math.abs(sim.moving) * T; if (this.crawled > 0.3) { this.crawled = 0; this.splat(p.x - sim.n[0] * 0.26, p.y - sim.n[1] * 0.26, sim.n[0], sim.n[1], 0.05 + Math.random() * 0.06, 5); } }
    if (sim.grip && sim.tack < 0.55 && Math.random() < T * 14) this.drip(p.x + (Math.random() - 0.5) * 0.4, p.y - 0.3, 0, -0.5, 0.03 + Math.random() * 0.03);
  }

  // --- Ansiktet ---------------------------------------------------------------------------
  face(sim, T) {
    const s = sim, i = s.input, air = !s.grip && !s.sling && !s.feather && !s.pipe, vy = s.p.vy, k = (r) => 1 - Math.exp(-T * r), full = s.charging ? s.charge : 0, sq = s.sq ? s.sq.c ?? 0 : 0;
    const g = this.glance; g[2] -= T; if (g[2] < 0) { g[0] = (Math.random() - 0.5) * 1.3; g[1] = (Math.random() - 0.3) * 0.7; g[2] = 0.8 + Math.random() * 2.6; }
    let gx = g[0], gy = g[1]; if (s.charging || s.sling) { gx = Math.cos(s.ang); gy = Math.sin(s.ang); } else if (air) { gx = clamp(s.p.vx * 0.15, -1, 1); gy = clamp(vy * 0.13, -1, 1); } else if (i.x || i.y) { gx = i.x; gy = i.y * 0.8; }
    if (this.kom) { const x = this.kom.x - this.mid[0], y = this.kom.y - this.mid[1], l = hyp(x, y) || 1; gx = x / l; gy = y / l; }
    this.gaze[0] += (gx - this.gaze[0]) * k(13); this.gaze[1] += (gy - this.gaze[1]) * k(13);
    this.blink -= T; if (this.blink < -0.11) this.blink = Math.random() < 0.2 ? 0.12 : 1.4 + Math.random() * 3.5;
    const fear = air ? clamp((-vy - 9) / 10, 0, 1) : 0, tired = s.grip ? clamp(1 - s.tack * 1.6, 0, 1) : 0, happy = Math.max(this.joy > 0 ? 1 : 0, air && vy > 3 ? clamp(vy / 14, 0.3, 1) : 0);
    let open = 1, wide = 1, w = 0.07, o = 0, sm = 0.7;
    if (s.charging) { open = 1.08 - 0.42 * full; w = 0.06 + 0.02 * full; sm = 0.8 + 0.5 * full; }
    if (s.sling?.ph === 0) { open = 1.15; w = 0.06; o = 0.75; } if (s.sling?.ph === 2) { open = 0.4; w = 0.09; o = 0; sm = 0.9; }
    if (happy) { open = 1.05; w = 0.085; o = 0.3 + 0.6 * happy; sm = 1; }
    if (fear) { open = 1 + 0.25 * fear; wide = 1 + 0.2 * fear; w = 0.07; o = 0.3 + 0.6 * fear; sm = -0.4; }
    if (tired) { open = 1 - 0.35 * tired; sm = 0.5 - 1.4 * tired; }
    if (sq) { open = 0.35; w = 0.1; o = 0; sm = -0.5; }
    if (s.feather) { open = 0.55; w = 0.09; o = 0; sm = 1.2; }
    if (s.p.sail) { open = 0.7; w = 0.1; o = 0.15; sm = 1.2; }
    if (this.baby > 0.5 && !air && !s.charging) { sm = 0.9; w = 0.05; } if (this.nope > 0.02) { open = this.nope > 0.6 ? 0.2 : 1.1; w = 0.05; o = this.nope > 0.6 ? 0 : 0.35; sm = -1; } if (this.kom) { open = 1.2; w = 0.075; o = 0.35 + 0.6 * this.kom.u; sm = 1; }
    if (this.squint > 0) { open = 0.12; wide = 1.3; w = 0.08; o = 0; sm = -0.8; }
    if (s.knust) { const u = s.knust.T - s.knust.t; open = u > 0.5 ? 1.15 : 0.12; wide = u > 0.5 ? 1.15 : 1.3; w = 0.1; o = 0; sm = u > 0.5 ? -0.9 : 0.6; this.blink = 0.6; }
    if (this.blink < 0 && s.grip) open = 0.1; if (this.asleep) { open = 0.09; w = 0.05; o = 0; sm = 0.2; }
    const m = this.mouth; m.w += (w - m.w) * k(20); m.o += (o - m.o) * k(24); m.s += (sm - m.s) * k(16); this.open += (open - this.open) * k(38); this.wide += (wide - this.wide) * k(30);
    let lw = 0; for (const p of this.q) if (Math.abs(p.y - this.mid[1]) < 0.13) lw = Math.max(lw, Math.abs(p.x - this.mid[0])); this.lw = (this.lw ?? R) + ((lw || this.hw) - (this.lw ?? R)) * k(25);
    this.big = Math.min(clamp(this.hh / 0.4, 0.55, 1.12), clamp(this.lw / 0.36, 0.72, 1.12));
    if (this.spin) { const q = this.spin; q.t += T; const u = Math.min(1, q.t / q.sec); this.roll = q.from * (1 - u) + q.to * (1 - (1 - u) ** 2.2); if (u >= 1) { this.spin = null; this.roll = 0; } } else if (!(s.moving && this.ball > 0.05)) this.roll += ((s.p.sail ? -this.cupA * 0.55 : 0) - this.roll) * k(20);
    const ru = s.moving && this.ball > 0.05 && s.grip?.kind === 'surf'; if (ru) { this.spin = null; this.roll -= (s.moving / 0.43) * T * Math.min(1, this.ball * 1.6); this.rulla = true; } else if (this.rulla) { this.rulla = false; this.roll = Math.atan2(Math.sin(this.roll), Math.cos(this.roll)); }
    if (!air && this.spin) { this.spin = null; this.roll = Math.atan2(Math.sin(this.roll), Math.cos(this.roll)); }
    const fw = this.tail * 0.12; this.F = [this.mid[0] + this.gaze[0] * 0.1 * clamp(this.hw / R, 0.6, 1.3) + Math.cos(s.vis.ang) * fw, this.mid[1] + this.gaze[1] * 0.06 + Math.sin(s.vis.ang) * fw * 0.7];
    // fjæra på hodet, og de du har funnet
    const roof = s.grip?.kind === 'surf' && s.n[1] < -0.5, arm = this.arm && Math.abs(Math.atan2(Math.sin(this.arm.a - UP), Math.cos(this.arm.a - UP))) < 0.75; let cr = UP - 0.1; if (this.par > 0.3) cr = UP + 0.75; else if (roof) cr = -0.1; else if (arm) cr = this.arm.a - 0.95; this.crown += (cr - this.crown) * k(14); // fjæra viker for tråden og for taket
    const f = this.tuft, want = roof ? -0.5 : s.charging && !s.sling ? Math.atan2(1 - 0.75 * full * Math.sin(s.ang), -1.5 * full * Math.cos(s.ang) + 0.3) + 0.09 * Math.max(0, full - 0.6) * Math.sin(this.t * 46) : Math.atan2(1.0 - vy * 0.075 * (air ? 1 : 0), -s.p.vx * 0.09 - (s.moving || 0) * 0.12 + 0.25 + Math.sin(this.t * 1.7) * 0.08), da = Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)); f.v += (da * 210 - f.v * 9) * T; f.a += f.v * T;
    this.flap = Math.max(0, this.flap - T * 2.2); this.wing += ((this.flap ? 0.5 + 0.5 * Math.cos(this.flap * 19) : 0) * 0.9 + (air ? clamp(0.55 - vy * 0.03, 0.2, 0.9) : 0) * (this.flap ? 0.1 : 1) - this.wing) * k(22); if (s.p.sail) this.wing = 0.95 + 0.08 * Math.sin(this.t * 24); if (s.feather) this.wing = 0.6 + 0.35 * Math.sin(this.t * 3);
  }

  // --- Slyngen: halve kroppen kastes ut i en tråd, legger seg rundt snella og drar resten etter ------------
  split(sim, T) {
    const S = sim.sling, want = S ? 0.8 : sim.half && !(this.del?.t < 0.16) ? (sim.p.sail ? 0.66 : 0.68) : sim.p.sail ? 0.8 : 1; this.szv += ((want - this.sz) * 420 - this.szv * 17) * T; this.sz = clamp(this.sz + this.szv * T, 0.6, 1.26); // halvparten er ute, så resten blir mindre
    if (!S) { const A = this.arm; if (A?.wrap > 0.5 && !sim.pipe) { this.rest = { x: A.c[0], y: A.c[1], t: 0 }; this.v2 += 7; this.p2 = A.a; for (let i = 0; i < 7; i++) { const a = Math.random() * TAU; this.drip(A.c[0] + Math.cos(a) * 0.35, A.c[1] + Math.sin(a) * 0.35, Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.02 + Math.random() * 0.03); } } this.arm = null; if (this.rest && (this.rest.t += T) > 0.2) this.rest = null; return; } this.rest = null;
    const A = (this.arm ||= { amp: 0, wrap: 0, t: 0, jig: 0, bow: 0 }), c = sim.spoolPos(S.id, sim.t, [0, 0]), a = Math.atan2(c[1] - this.mid[1], c[0] - this.mid[0]); A.t += T;
    A.c = c; A.a = a; A.ph = S.ph; A.full = S.ph === 1 ? sim.charge : 0; const len = hyp(c[0] - this.mid[0], c[1] - this.mid[1]);
    if (S.ph === 0) { const u = clamp(S.t / S.T, 0, 1); A.reach = 0.25 + (len - 0.1) * (1 - (1 - u) ** 1.6); A.amp = 0.2 * (1 - u * 0.5); }
    else {
      if (!A.wrap) { A.amp = 0.17; A.jig = 1; A.a0 = a; } A.wrap = Math.min(1, A.wrap + T / 0.13); A.reach = len; A.jig *= Math.exp(-T * 6);
      A.amp *= Math.exp(-T * (S.ph === 2 ? 30 : 5.5)); if (S.ph === 1 && A.full > 0.75) A.amp = Math.max(A.amp, (A.full - 0.75) * 0.1);
      A.bow += (clamp(S.w * 0.045, -0.3, 0.3) - A.bow) * Math.min(1, T * 12);
    }
  }

  // En myk pølse med ulik tykkelse. Normalene følger formen, så ender og overganger blir runde. Fargen kan være en funksjon av punktet: [farge, glød]
  sweep(pts, rad, farge, z, wrap = 1) {
    const g = this.geo, S = 12, n = pts.length, base = g.v.length / 14;
    for (let i = 0; i < n; i++) {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = hyp(dx, dy) || 1e-4, tx = dx / l, ty = dy / l, sl = clamp((rad[Math.min(n - 1, i + 1)] - rad[Math.max(0, i - 1)]) / l, -3, 3), m = 1 / Math.sqrt(1 + sl * sl), r = rad[i], F = typeof farge === 'function' ? farge(i) : null, col = F ? F[0] : farge, g0 = g.glow; if (F) g.glow = g0 + F[1];
      for (let k = 0; k <= S; k++) { const b = (k / S) * TAU, c = Math.cos(b), s = Math.sin(b); g.vert([pts[i][0] - ty * c * r, pts[i][1] + tx * c * r, z + s * r], [(-ty * c - tx * sl) * m, (tx * c - ty * sl) * m, s * m], col, M.GELE, pts[i][0] * 0.35 * wrap, 0.12 + c * r * 0.4); }
      g.glow = g0;
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) { const a = base + i * (S + 1) + k, b = a + 1, c = a + S + 1, d = c + 1; g.tri(a, b, d); g.tri(a, d, c); }
  }

  // Slyngen er én seig masse: kroppen er den tunge dråpen, halsen tynnes ut på midten som tyggegummi, og resten sitter klistret rundt snella.
  // Halsen går ut av begge rundingene i samme retning som de selv har, så det aldri blir en skjøt.
  hals(col, z, VARM, x1, y1, Ro, o) {
    const [bx, by] = this.mid, dx = x1 - bx, dy = y1 - by, D = hyp(dx, dy); if (D < 0.12) return; const a = Math.atan2(dy, dx), ca = dx / D, sa = dy / D, F = 0.95, cf = Math.cos(F), sf = Math.sin(F), rl = this.edge(a + F), rr = this.edge(a - F), r0 = (rl + rr) / 2, d0 = r0 * cf, w0 = r0 * sf, skj = ((rl - rr) / 2) * sf, d1 = D - Ro * cf, w1 = Ro * sf, H = o.H || 0, span = d1 - d0;
    const P = []; let thin = clamp((o.tykk ?? 0.2) / (0.75 + 0.42 * D), 0.03, 0.2) * (1 - 0.3 * H); const L = (w) => (2 * Math.max(0, w - thin) * w) / Math.max(0.05, Math.sqrt(Math.max(0.003, (w / sf) ** 2 - w * w)));
    const zr0 = (0.985 * (this.zAt(bx + ca * d0, by + sa * d0) - this.z)) / w0, zr1 = o.ring ? 0.1 / w1 : 1, put = (d, w, zk, u) => P.push({ d, w: Math.max(0.004, w), zk, u });
    if (span > 0.06) {
      const maks = Math.min(w0, w1) * 0.97; for (let i = 0; i < 40 && L(w0) + L(w1) > span && thin < maks; i++) thin = Math.min(maks, thin * 1.1); const l0 = Math.min(L(w0), span * 0.6), l1 = Math.min(L(w1), span * 0.6), n = Math.max(18, Math.round(span * 13));
      put(d0 * 0.45, w0 * 0.8, zr0 * 0.9, 0); for (let i = 0; i <= n; i++) { const u = i / n, d = d0 + span * u, p = clamp(1 - (d - d0) / Math.max(0.02, l0), 0, 1), q = clamp(1 - (d1 - d) / Math.max(0.02, l1), 0, 1); put(d, thin + (w0 - thin) * p * p + (w1 - thin) * q * q, 1 + (zr0 - 1) * p + (zr1 - 1) * q, u); }
    } else { put(d0 * 0.45, w0 * 0.8, zr0 * 0.9, 0); put(d1, w1, zr1, 1); }
    if (o.ring) put(D, w1 * 0.7, zr1, 1); else for (let i = 1; i <= 9; i++) { const f = F + (i / 9) * (Math.PI - F); put(D - Ro * Math.cos(f), Ro * Math.sin(f), 1, 1); }
    const g = this.geo, S = 14, base = g.v.length / 14, n = P.length, g0 = g.glow, lys = mix(col, [0.86, 1, 0.45], 0.55), pos = P.map(({ d, u }) => { const e = Math.sin(Math.PI * u), v = e * ((o.amp || 0) * Math.sin(d * 4.6 - (o.t || 0) * 44) + (o.bow || 0) * D * 0.35) + skj * (1 - u) ** 3; return [bx + ca * d - sa * v, by + sa * d + ca * v]; });
    for (let i = 0; i < n; i++) {
      const A = pos[Math.max(0, i - 1)], B = pos[Math.min(n - 1, i + 1)], X = B[0] - A[0], Y = B[1] - A[1], l = hyp(X, Y) || 1e-4, tx = X / l, ty = Y / l, j0 = i === 1 ? 1 : Math.max(0, i - 1), j1 = Math.min(n - 1, i + 1), sl = clamp((P[j1].w - P[j0].w) / Math.max(1e-4, hyp(pos[j1][0] - pos[j0][0], pos[j1][1] - pos[j0][1])), -4, 4), m = 1 / Math.sqrt(1 + sl * sl), { w, zk, d, u } = P[i], tynn = clamp(1 - (w - 0.05) / 0.16, 0, 1) * Math.sin(Math.PI * u) ** 0.5, c0 = mix(mix(col, lys, 0.6 * tynn), VARM, H * (0.25 + 0.75 * tynn)); // der massen er tynn, skinner lyset gjennom
      g.glow = g0 + (0.03 + 0.34 * H) * tynn; for (let k = 0; k <= S; k++) { const b = (k / S) * TAU, c = Math.cos(b), q = Math.sin(b); g.vert([pos[i][0] - ty * c * w, pos[i][1] + tx * c * w, z + 0.005 + q * w * zk], [(-ty * c - tx * sl) * m, (tx * c - ty * sl) * m, q * m], c0, M.GELE, 0.2, sa * Math.min(d, 0.42) + tx * c * w * 0.5); }
    }
    g.glow = g0; for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) { const a = base + i * (S + 1) + k, b = a + 1, c = a + S + 1, d = c + 1; g.tri(a, b, d); g.tri(a, d, c); }
  }
  limb(col, z, VARM) {
    const A = this.arm; if (!A) { const r = this.rest; if (r) { const u = r.t / 0.2, k = (1 - u) ** 1.7; this.hals(mix(col, VARM, 0.5 * (1 - u)), z, VARM, this.mid[0] + (r.x - this.mid[0]) * k, this.mid[1] + (r.y - this.mid[1]) * k, 0.17 - 0.07 * u, { amp: 0.1 * u, t: r.t, tykk: 0.16 }); } return; } // slipp: enden rives løs fra snella og smekker inn i kroppen
    if (A.ph === 0) { const d = Math.max(0.2, A.reach - 0.12); this.hals(col, z, VARM, this.mid[0] + Math.cos(A.a) * d, this.mid[1] + Math.sin(A.a) * d, 0.2, { amp: A.amp * 0.8, t: A.t, tykk: 0.24 }); return; }
    const e = ease(A.wrap), H = A.full; this.hals(col, z, VARM, A.c[0], A.c[1], 0.2 + 0.2 * e, { ring: true, amp: A.amp + (H > 0.85 ? 0.012 : 0), bow: A.bow, t: A.t, H, tykk: 0.2 });
    const n = 38, P = [], Q = [], b = A.a + Math.PI; for (let i = 0; i <= n; i++) { const f = (i / n) * 2 - 1, an = b + f * Math.PI * e, w = 1 + A.jig * 0.3 * Math.cos(A.t * 40 + f * 6), end = e < 1 ? Math.sqrt(Math.max(0, 1 - f ** 6)) : 1, tung = 0.9 + 0.22 * (0.5 + 0.5 * Math.cos(f * Math.PI)); P.push([A.c[0] + Math.cos(an) * 0.29, A.c[1] + Math.sin(an) * 0.29]); Q.push(0.108 * w * end * tung); } this.sweep(P, Q, mix(col, VARM, 0.3 * H), z + 0.005, 0.6);
  }

  // Paraplyen: spretter opp, henger etter i svingene og vrenges når du faller fort
  shield(sim, T) {
    this.parv += (((this.skjerm && !sim.p.sail ? 1 : 0) - this.par) * 260 - this.parv * 15) * T; this.par = clamp(this.par + this.parv * T, 0, 1.25);
    const air = !sim.grip && !sim.sq, want = -0.2 + clamp(sim.p.vx * 0.07, -0.55, 0.55) + (sim.moving || 0) * 0.05 + 0.05 * Math.sin(this.t * 1.9); this.leanv += ((want - this.lean) * 130 - this.leanv * 9) * T; this.lean += this.leanv * T;
    this.inv += ((air && sim.p.vy < -10 ? 1 : 0) - this.inv) * Math.min(1, T * 14);
  }

  // Fallskjermen: overkroppen blåses opp til en skjerm, resten dingler under i tråder. Den tar igjen svingene, buler i oppdrift og siger sammen når tida renner ut
  chute(sim, T) {
    const on = sim.p.sail ? 1 : 0, low = on ? clamp(1 - sim.sailT / 0.55, 0, 1) : 0, lift = on && sim.oppe ? 1 : 0;
    this.cupv += (((on ? 1 + 0.13 * lift - 0.3 * low + 0.03 * Math.sin(this.t * 6.5) : 0) - this.cup) * (on ? 340 : 520) - this.cupv * (on ? 15 : 30)) * T; this.cup = clamp(this.cup + this.cupv * T, 0, 1.3);
    const want = on ? clamp(sim.p.vx * 0.055 + sim.input.x * 0.26, -0.6, 0.6) + 0.05 * Math.sin(this.t * 2.3) : 0; this.cupAv += ((want - this.cupA) * 75 - this.cupAv * 5.5) * T; this.cupA = clamp(this.cupA + this.cupAv * T, -0.9, 0.9);
    let H = 0.7; if (on) while (H > 0.3 && [-0.45, 0, 0.45].some((o) => sim.inside(this.mid[0] + o, this.mid[1] + H + 0.36))) H -= 0.08; this.cupH += (H - this.cupH) * Math.min(1, T * 18); // trykkes ned under tak
    this.cupF += (0.018 + 0.03 * lift + 0.07 * low - this.cupF) * Math.min(1, T * 10);
  }
  // Fra skjermens eget rom til verden: x sideveis, h oppover langs tråden, d mot kamera
  cupAt(x, h, d) { const c = Math.cos(this.cupA), s = Math.sin(this.cupA); return [this.mid[0] + x * c + h * s, this.mid[1] - x * s + h * c, this.z + d]; }
  canopy(col) {
    const o = this.cup; if (o < 0.05) return; const g = this.geo, m = Math.min(1, this.sz / 0.8), W = 0.86 * o * m, D = 0.46 * Math.min(1.1, o ** 0.7) * m, H = 0.12 + (this.cupH - 0.12) * Math.min(1, o), F = 40, J = 9, t = this.t;
    const pt = (u, f, inn) => { const th = u * 1.78, b = Math.abs(Math.sin(f * 4)) ** 0.7, r = W * (inn ? 0.93 : 1) * Math.sin(th) * (0.91 + 0.09 * b), h = H + D * (Math.cos(th) + 0.2) * (inn ? 0.88 : 1) - 0.07 * u ** 4 * (1 - b) * o + this.cupF * u * u * Math.sin(f * 3 + t * 19) + r * Math.sin(f) * 0.2; return this.cupAt(r * Math.cos(f), h, r * Math.sin(f) * 0.62); };
    const rows = []; for (let j = 0; j <= J; j++) rows.push([Math.max(0.012, j / J), false]); for (let j = J; j >= 0; j--) rows.push([Math.max(0.012, j / J), true]);
    const P = rows.map(([u, inn]) => Array.from({ length: F + 1 }, (_, i) => pt(u, (i / F) * TAU, inn))), ute = mix(col, [1, 0.97, 0.8], 0.1), inne = mix(col, [0.05, 0.09, 0.03], 0.4), base = g.v.length / 14;
    for (let j = 0; j < P.length; j++) for (let i = 0; i <= F; i++) {
      const a = P[Math.max(0, j - 1)][i], b = P[Math.min(P.length - 1, j + 1)][i], c = P[j][(i + F - 1) % F], d = P[j][(i + 1) % F], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = hyp(...n) || 1, q = P[j][i];
      g.vert(q, [-n[0] / l, -n[1] / l, -n[2] / l], rows[j][1] ? inne : ute, M.GELE, (i / F) * 2, rows[j][0] * 0.6);
    }
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < F; i++) { const a = base + j * (F + 1) + i, b = a + 1, c = a + F + 1, d = c + 1; g.tri(a, b, d); g.tri(a, d, c); }
    for (const k of [0, 1, 2.14, 3.14, 4.4, 5.02]) { const f = (Math.round((k * 4) / Math.PI) * Math.PI) / 4, a = pt(0.97, f, true), e = this.cupAt(Math.cos(f) * 0.1 * m, 0.2 * m, Math.sin(f) * 0.1), v0 = g.v.length; g.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((s) => [0, 1, 2].map((q) => a[q] + (e[q] - a[q]) * s)), (s) => 0.017 + 0.045 * Math.abs(2 * s - 1) ** 3, col, M.GELE, { sides: 7 }); for (let i = v0; i < g.v.length; i += 14) { g.v[i + 10] = g.v[i] * 0.3; g.v[i + 11] = 0; } }
  }

  // Avstand til kanten i en retning, og høyden på skallet over et punkt
  edge(a) { const u = a / TAU, f = (u - Math.floor(u)) * N, i = Math.floor(f), k = f - i; return this.q[i % N].r * (1 - k) + this.q[(i + 1) % N].r * k; }
  zAt(x, y) { const dx = x - this.mid[0], dy = y - this.mid[1], r = clamp(hyp(dx, dy) / this.edge(Math.atan2(dy, dx)), 0, 0.985); return this.z + this.dep * Math.sqrt(1 - r ** 2.5); }

  sep() { return clamp(this.lw * (0.35 + 0.07 * this.baby), 0.09, 0.158); }
  // Kropp, tråder og spor som én form. Alt i samme matte masse som resten av verden er laget av
  build(heat, z) {
    const g = this.geo, q = this.q; g.v.length = 0; g.i.length = 0; this.z = z; if (!q.length) return g;
    const col = (this.col = mix(mix(mix(this.gold ? GOLD : MOSE, BABY, this.baby * 0.92), [1, 1, 0.8], this.lys * 0.45), HOT, heat * 0.2)), [cx, cy] = this.mid; g.seed = 0; const glo = g.glow = this.lys * 0.35, ca = Math.cos(this.sim?.ang ?? UP), sa = Math.sin(this.sim?.ang ?? UP), VARM = mix([0.72, 1, 0.16], [1, 0.8, 0.16], heat), puls = 0.86 + 0.14 * Math.sin(this.fase * 0.9);
    const tau = (pts, r, sides = 9) => { const v0 = g.v.length; g.tube(pts, r, col, M.GELE, { sides }); for (let i = v0; i < g.v.length; i += 14) { g.v[i + 10] = g.v[i] * 0.3; g.v[i + 11] = 0; } };
    let mean = 0; for (const p of q) mean += p.r / N; const dep = (this.dep = clamp((R * R * R * this.sz ** 3) / (mean * mean), 0.28, 0.5));
    const nr = q.map((p, i) => { const l = q[(i + N - 1) % N], r = q[(i + 1) % N], x = r.y - l.y, y = l.x - r.x, m = hyp(x, y) || 1; return [x / m, y / m]; });
    const kinn = []; if (this.F && this.dam < 0.02) { const c = Math.cos(this.roll), s = Math.sin(this.roll), F = clamp(((this.lade || 0) - 0.3) / 0.7, 0, 1), by = this.baby, e = this.sep() + 0.075 + 0.012 * F, d = (0.075 + 0.01 * by) * this.big; for (const sd of [-1, 1]) kinn.push([this.F[0] + sd * e * c + d * s, this.F[1] + sd * e * s - d * c, 0.05 + 0.016 * F, 0.5 + 0.3 * F + 0.1 * by]); } // kinnene er malt på
    for (let j = 0; j <= LAT; j++) { const f = (j / LAT) * Math.PI - UP, cf = Math.cos(f), s = Math.sin(f), c = cf ** 0.8; for (let i = 0; i <= N; i++) { const p = q[i % N], n0 = nr[i % N], n = [n0[0], n0[1]], ux = p.c * c * R, uy = p.s * c * R; let k = col;
      if (heat > 0.01) { // et lys tennes i magen og siger mot siktet, og myke ringer brer seg ut fra det
        const X = ((p.x - cx) * c) / R - 0.22 * heat * ca, Y = ((p.y - cy) * c) / R - 0.22 * heat * sa, d = hyp(X, Y), inn = s > 0 ? Math.exp(-d * d * 2.6) : 0, b = (0.5 + 0.5 * Math.sin(d * 6.5 - this.fase)) ** 3; k = mix(col, VARM, heat * (0.3 + 0.7 * inn)); g.glow = glo + heat * (0.06 + 0.3 * inn * puls + 0.09 * b); const m = (0.16 * heat * Math.cos(d * 6.5 - this.fase)) / (d + 0.2); n[0] += m * X; n[1] += m * Y; }
      if (s > 0) for (const [X, Y, r, m] of kinn) { const u = cx + (p.x - cx) * c - X, v = cy + (p.y - cy) * c - Y, e = Math.exp(-(((u * u + v * v * 1.7) / (r * r)) ** 1.3)) * m; if (e > 0.01) k = mix(k, [0.95, 0.27, 0.2], e); }
      g.vert([cx + (p.x - cx) * c, cy + (p.y - cy) * c, z + s * dep], [n[0] * cf, n[1] * cf, s], k, M.GELE, ux, uy); } } g.glow = glo;
    for (let j = 0; j < LAT; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; g.tri(a, b, d); g.tri(a, d, c); }
    this.limb(col, z, VARM); this.canopy(col); this.bro(this.sim, col, z);
    if (this.baby > 0.05) { // en krøll på hodet der fjæra pleier å stå
      const a = this.crown + this.roll + 0.1, r = this.edge(a) * 0.93, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, w = this.tuft.a - UP - this.nope * 1.4, b = this.baby, P = [], Q = []; for (let i = 0; i <= 12; i++) { const k = i / 12, th = a + w * k + 4.4 * k * k; P.push([(P.at(-1)?.[0] ?? x) + Math.cos(th) * 0.024 * b, (P.at(-1)?.[1] ?? y) + Math.sin(th) * 0.024 * b]); Q.push(0.034 * b * (1 - 0.62 * k)); } Q.push(0.004); P.push([P[12][0] + 0.004, P[12][1]]); this.sweep(P, Q, col, z + 0.03);
    }
    for (const s of this.strands) { if (s.d === undefined) continue; const k = clamp(1 - s.d / (s.max + 0.45), 0.05, 1), n = 8, pts = [], ex = cx - (cx - s.x) * 0.3, ey = cy - (cy - s.y) * 0.3; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([s.x + (ex - s.x) * t, s.y + (ey - s.y) * t, z]); } tau(pts, (t) => s.r * (0.12 + k * 0.5 + 1.5 * Math.abs(2 * t - 1) ** 3), 8); }
    if (this.path.length > 5 && this.trail > 0.05) { const pts = this.path.slice(0, -1).map((p) => [p[0], p[1], z - 0.2]); if (pts.every((p, i) => !i || hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.004)) tau(pts, (t) => 0.004 + 0.17 * Math.min(1, this.trail * 1.6) * t ** 2.2); }
    if (this.asleep && this.F) { const r = 0.02 + 0.15 * Math.max(0, Math.sin(this.t * 1.9)) ** 0.7; this.snork = [this.F[0] + 0.1 + r * 0.7, this.F[1] - 0.05 + r * 0.35, r]; } else this.snork = null;
    // munnen er en strek, eller et lite hull når den roper
    const m = this.mouth; g.glow = 0; if (this.F && m.o < 0.2) { const c = Math.cos(this.roll), s = Math.sin(this.roll), w = m.w * this.big, pts = []; for (let i = 0; i <= 8; i++) { const u = (i / 8) * 2 - 1, x = u * w, y = -0.115 * this.big + m.s * 0.035 * (u * u - 0.5), X = this.F[0] + x * c - y * s, Y = this.F[1] + x * s + y * c; pts.push([X, Y, this.zAt(X, Y)]); } g.tube(pts, 0.0145 * this.big, MORK, M.GUMMI, { sides: 6 }); }
    return g;
  }

  // it(mesh, matrise, farge, x) tegner de løse delene
  draw(it, near, feathers) {
    if (!this.F) return; const W = [1, 0.97, 0.9, 1], gc = [...this.col, 1], b = this.big;
    const by = this.baby, eye = (x, y, z, r, k) => it('oye', mat(x, y, z, r, 0.066 * k * this.wide, 0.1 * k * Math.max(0.09, this.open), 0.045 * k), [1, 1, 1, 1]);
    const f = this.tuft.a;
    {
      const c = Math.cos(this.roll), s = Math.sin(this.roll), at = (x, y) => [this.F[0] + x * c - y * s, this.F[1] + x * s + y * c], sep = this.sep();
      const D = this.dam, dt = this.damT;
      for (const sd of [-1, 1]) { let [x, y] = at(sd * sep, (0.05 - 0.04 * by) * b), z = this.zAt(x, y) - 0.008, r = this.roll, kk = b * (1 + 0.42 * by);
        if (D > 0.02) { // øynene har mistet hverandre: det ene ligger på dammen, det andre kom ned litt senere
          const u = clamp(dt / (sd > 0 ? 0.62 : 0.3), 0, 1), X = this.mid[0] + sd * (sd > 0 ? 0.52 : 0.3) * u, Y = this.mid[1] + this.hh * 0.55 + (sd > 0 ? 3.6 : 1.1) * u * (1 - u) + 0.03 * Math.abs(Math.sin(dt * 5 + sd)) * (u < 1 ? 0 : 1); x += (X - x) * D; y += (Y - y) * D; z += (this.z + 0.42 - z) * D; r += D * (sd * 0.5 + (u < 1 ? sd * u * 9 : 0.35 * Math.sin(dt * 3.1 + sd * 2))); kk += (0.92 + 0.14 * sd - kk) * D; }
        eye(x, y, z, r, kk); }
      if (this.mouth.o >= 0.2) { const [x, y] = at(0, -0.13 * b), o = this.mouth.o; it('munn', mat(x, y, this.zAt(x, y) - 0.012, this.roll, this.mouth.w * b, (0.03 + 0.075 * o) * b, 0.03), [1, 1, 1, 1]); }
      const top = (a) => { const r = this.edge(a) * 0.92; return [this.mid[0] + Math.cos(a) * r, this.mid[1] + Math.sin(a) * r]; }, h = top(this.crown + this.roll), cu = clamp(this.cup, 0, 1); if (cu > 0.05) { const q = this.cupAt(0, this.cupH + 0.5 * this.cup, 0); h[0] += (q[0] - h[0]) * cu; h[1] += (q[1] - h[1]) * cu; } if (this.dam > 0.02) { const S = this.sim?.knust, u = S ? clamp(S.t / (S.T - 0.25), 0, 1) : 1, y = u < 0.16 ? 1 - (1 - u / 0.16) ** 2 : 1 - (u - 0.16) / 0.84; h[1] += 1.9 * y; h[0] += 0.55 * Math.sin(u * 13) * y; } if (!this.bare) { const e = ease(this.fj), H = this.topp, y = Math.sin(e * Math.PI) * 0.55; it('dunk', mat(h[0] + (H[0] - h[0]) * e, h[1] + (H[1] - h[1]) * e + y, this.z + 0.02 + 0.12 * Math.sin(e * Math.PI) + 0.3 * (this.ball || 0), (f + this.roll) * (1 - e) + (this.kom ? Math.atan2(Math.sin(this.kom.a + 2.6), Math.cos(this.kom.a + 2.6)) : UP + 0.35 + 0.1 * Math.sin(this.t * 2.6)) * e + Math.sin(e * Math.PI) * 1.2, (0.6 - 0.1 * e) * (1 - (this.ball || 0) * 0.5 * (1 - Math.sin(this.crown + this.roll)) * 0.8)), W, [0.04, 0, 0, 1]); }
      // annethvert dun du finner blir en vingefjær
      for (let i = 0; i < (by > 0.5 ? 0 : Math.min(6, Math.floor(feathers / 2))); i++) { const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2), o = this.wing, a = -1.0 + 1.5 * o - k * 0.36 * (0.55 + 0.45 * o), p = top(sd > 0 ? -0.05 : Math.PI + 0.05); it('dunk', mat(p[0] - sd * 0.05, p[1] - k * 0.04, this.z - 0.04 - k * 0.04, sd > 0 ? a : Math.PI - a, 0.4, 0.4 * -sd, 0.4), W, [0.04, 0, 0, 1]); }
    }
    if (this.par > 0.03) { // stanga holdes av en liten labb i siden
      const o = this.par, hx = this.mid[0] + this.hw * 0.86, hy = this.mid[1] - 0.04, a = -this.lean, up = 0.98 + 0.12 * o, L = 0.45 + 0.75 * o, shut = 0.16 + 0.84 * o, tx = hx + Math.sin(this.lean) * L, ty = hy + Math.cos(this.lean) * L, z = this.z + 0.34, flap = 1 + 0.03 * Math.sin(this.t * 23) * Math.min(1, hyp(...this.pv) / 8);
      it('stang', mat(hx, hy, z, a, up, L, up), W); it('halv', mat(hx, hy, z, 0.5, 0.115, 0.095, 0.1), gc); it('skjerm', mat(tx, ty, z, a, 0.8 * shut * flap, (1.25 - 0.45 * o) * (1 - 1.75 * this.inv), 0.72 * shut), [1, 1, 1, 1]);
    }
    for (const s of this.sleep ? [this.sleep] : []) { // halvparten: sover der du la den, og kommer flygende når du roper
      const H = s.H, z = this.z; if (!near(H.y)) continue;
      const gr = [...(this.gold ? GOLD : MOSE), 1];
      if (H.st === 'ute') { // sover med fjæra på, og blåser bobler
        const br = Math.sin(this.t * 2.6), b2 = 1 + 0.05 * br, D = this.del, k = clamp((s.t - 0.08) / 0.4, 0, 1), pop = D ? 1 + 0.4 * Math.sin(k * 9) * (1 - k) * (k > 0 ? 1 : 0) - 0.25 * (1 - k) : 1, a = Math.atan2(H.ny, H.nx) - UP, hh = 0.25 * b2 * pop, x = H.x - H.nx * (0.27 - hh * 0.86), y = H.y - H.ny * (0.27 - hh * 0.86), c = Math.cos(a), n = Math.sin(a), at = (u, v) => [x + c * u - n * v, y + n * u + c * v];
        it('halv', mat(x, y, z, a, 0.38 / Math.sqrt(b2 * pop), hh, 0.35), gr); const vaken = s.t < 0.75; for (const sd of [-1, 1]) { const [u, v] = at(sd * 0.13, 0.02); if (vaken) it('oye', mat(u, v, z + 0.32, a, 0.045, 0.07 * clamp((0.75 - s.t) * 4, 0.1, 1), 0.035), [1, 1, 1, 1]); else it('sover', mat(u, v, z + 0.335, a), W); }
        if (s.t > 1.4) { const q = (s.t * 0.42) % 1, r = q < 0.86 ? 0.09 * Math.sin((q / 0.86) * 1.75) : 0, [u, v] = at(0.05 + r * 0.8, -0.04 + r * 0.3); if (r > 0.01) it('halv', mat(u, v, z + 0.36, 0, r), [...mix(gr, [1, 1, 1], 0.5), 1]); }
      } else if (this.kom) { const K = this.kom, c = Math.cos(K.a), n = Math.sin(K.a); for (const sd of [-1, 1]) it('oye', mat(K.x + c * 0.07 - n * sd * 0.07 * (c < 0 ? -1 : 1), K.y + n * 0.07 + Math.abs(c) * 0.05 + sd * 0.0 , z + 0.31, 0, 0.042, 0.066, 0.035), [1, 1, 1, 1]); }
    }
    if (this.snork) { const [x, y, r] = this.snork; it('boble', mat(x, y, this.z + 0.5, 0, r), [0.8, 0.95, 1, 1], [0.1, 0, 0, 0.45]); it('bobleglans', mat(x, y, this.z + 0.5, 0, r), [1, 1, 1, 1], [0.3, 0, 0, 0.9]); for (let i = 0; i < 3; i++) { const u = (this.t * 0.302 + i / 3) % 1, k = Math.sin(u * Math.PI); it('zzz', mat(this.mid[0] + 0.42 + u * 0.75 + 0.1 * Math.sin(u * 9 + i), this.mid[1] + 0.38 + u * 1.25, this.z + 0.35, -0.2 + 0.25 * Math.sin(u * 7), (0.12 + 0.2 * u) * k), [0.96, 0.92, 0.82, 1], [0.12, 0, 0, 1]); } }
    for (const b of this.biter) { const w = b.ro ? 1 + 0.08 * Math.sin(this.t * 13 + b.i * 2) : 1, v = b.ro ? 0 : Math.min(0.5, hyp(b.vx, b.vy) * 0.05); it('halv', mat(b.x, b.y, this.z + b.z * (1 - Math.min(1, b.u)), b.ro || b.u ? 0 : Math.atan2(b.vy, b.vx), b.r * (b.ro ? 1.35 / w : 1 + v), b.r * (b.ro ? 0.8 * w : 1 - v * 0.5), b.r * 1.1), gc); }
    if (this.dam > 0.05 && this.sim?.knust) for (let i = 0; i < 3; i++) { const a = this.t * 4.2 + i * 2.094, k = this.dam * clamp((this.damT - 0.35) * 4, 0, 1); it('stjerne', mat(this.mid[0] + Math.cos(a) * 0.62, this.mid[1] + 0.62 + 0.07 * Math.sin(a * 2), this.z + Math.sin(a) * 0.5, a, 0.24 * k, 0.24 * k, 0.24 * k), [1, 0.82, 0.36, 1], [0.7, 0, 0, 1]); }
    for (const d of this.drops) { const v = hyp(d.vx, d.vy), s = 1 + Math.min(1.1, v * 0.07); it('halv', mat(d.x, d.y, this.z + 0.1, Math.atan2(d.vy, d.vx), d.r * s, d.r / Math.sqrt(s), d.r), gc); }
    for (const s of this.splats) if (near(s.y)) { const p = Math.min(1, s.t / 0.12), e = Math.min(1, (s.life - s.t) / 2.5), k = e * (p < 1 ? p * 1.3 : 1 + 0.3 * Math.exp(-(s.t - 0.12) * 9) * Math.cos(s.t * 30)); it('halv', mat(s.x, s.y, 0.12, s.a, s.r * 1.7 * k, s.r * 0.4 * k, s.r * 1.5 * k), gc.map((v, i) => (i < 3 ? v * 0.8 : v))); }
  }
}
