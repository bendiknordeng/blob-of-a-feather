// Fysikkjernen. Ren og deterministisk: ingen DOM, ingen tilfeldighet, ingen klokke.
// Klumpen kolliderer som én liten kule, så hoppene er til å stole på. Den myke kroppen (klump.js)
// følger etter og er bare til å se på.

import { Y } from './hoyde.js';

export const P = { RAATE: 0.5,
  H: 1 / 240,
  R: 0.26, // kollisjonsradius
  G: 18,
  VMIN: 5.2, // hopp ved et kjapt trykk
  VMAX: 11.6, // hopp ved full ladning, ca. 3,7 m
  CHARGE: 0.55, // sekunder til full ladning
  TURN: 2.1, // hvor fort A/D vrir siktet, rad/s
  CRAWL: 3.0, RULL: 7.4, RULLT: 1.1, // holder du retningen inne, går krypet over i rulling
  AIR: 15, // styring i lufta
  AIRMAX: 4.6,
  KICK: 7.9, // luftsprett, 1,7 m
  FALL: 36,
  TRAMP: 1.14, // trampolin: fart ut per fart inn. Samme trampolin om igjen gir farten tilbake, men aldri høyere enn det beste skuddet siden du sist hadde feste (padTop)
  PERFEKT: 0.09, // tillegg når du trykker akkurat idet du treffer
  TMIN: 8.5, TMAX: 31,
  SLAM: 12.5, // over dette (4,3 m fall) klasker du og spretter i stedet for å feste deg
  RIV: 15.5, // over dette river du deg løs fra knagger på vei ned
  WALL: 2.0, ROOF: 1.5, // sekunder du holder deg på vegg og under tak
  REDD: 0.8, RTID: 0.07, // redning: trykk akkurat idet du treffer bakken, og du får igjen 80 % av fallhøyden. Så mange sekunder for tidlig er lov
  KNUS: 12, // faller du lenger enn dette uten å redde deg, går du i knas og må samle deg
  PEG_D: 0.42,
  NAA: 4.0, NAAB: 6.3, KAST: 34, // hvor langt du kan kaste halve deg, det samme når du står støtt på et gulv, og hvor fort den flyr
  SVMIN: 8.5, SVMAX: 13, SLAD: 0.6, SMOM: 0.4, STOPP: 20, SHOLD: 2.4, // slynge: fart ved kort og fullt strekk, ladetid, andel av farten inn du beholder, tak, sekunder du holder
  SVIFTE: 1.2, SEIL: 1.5, SFALL: 1.9, SMAKS: 6.4, SRIV: 16, // svev: sekunder du holder deg flat, fallfart, fart sidelengs, og farten der seilet ikke lar seg åpne
  BLIV: 6.5, BBORTE: 2.2, // boble: sekunder den varer, og til det kommer en ny
  KNAPP: 0.8, HJEM: 32, // hvor nær en knapp du må ligge, og hvor fort halvdelen flyr hjem
};

export const MAT = {
  tre: { e: 0.12, mu: 0.75, grip: true },
  rust: { e: 0.2, mu: 0.6, grip: true },
  stein: { e: 0.1, mu: 0.8, grip: true },
  kork: { e: 0.02, mu: 0.95, grip: true },
  messing: { e: 0.25, mu: 0.45, grip: true },
  blank: { e: 0.3, mu: 0.04, grip: false },
  is: { e: 0.12, mu: 0.012, grip: false },
  gummi: { e: 0.92, mu: 0.03, grip: false },
  reir: { e: 0, mu: 1, grip: true },
};

const hyp = Math.hypot;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const UP = Math.PI / 2;
const turnTo = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -m, m); };

// Bevegelse som ren funksjon av tid. Gir { x, y, a } relativt til formens hvilestilling.
export function motionAt(m, t, out) {
  out.x = 0; out.y = 0; out.a = 0;
  if (!m) return out;
  if (m.kind === 'spin') out.a = m.speed * t + (m.phase || 0);
  else if (m.kind === 'tick') {
    // urverk: står stille, hopper ett hakk
    const s = t / m.period + (m.phase || 0);
    const n = Math.floor(s);
    const f = clamp((s - n) / m.snap, 0, 1);
    out.a = (n + f * f * (3 - 2 * f)) * m.step;
  } else if (m.kind === 'stans') { // presse: venter, slår ned, holder, og løfter seg tungt
    const q = (((t / m.period + (m.phase || 0)) % 1) + 1) % 1 * m.period, a = m.period - 1.15; let k = 0;
    if (q > a && q < a + 0.09) k = ((q - a) / 0.09) ** 2; else if (q >= a + 0.09 && q < a + 0.55) k = 1; else if (q >= a + 0.55) { const u = (q - a - 0.55) / 0.6; k = 1 - u * u * (3 - 2 * u); }
    out.y = -m.D * k;
  } else if (m.kind === 'bane') { // rundt i en ellipse
    const s = (t / m.period + (m.phase || 0)) * Math.PI * 2; out.x = m.dx * Math.cos(s); out.y = m.dy * Math.sin(s);
  } else if (m.kind === 'pendel') out.a = m.amp * Math.sin((t / m.period + (m.phase || 0)) * Math.PI * 2);
  else if (m.kind === 'gli') {
    const s = 0.5 - 0.5 * Math.cos((t / m.period + (m.phase || 0)) * Math.PI * 2);
    out.x = m.dx * s; out.y = m.dy * s;
  }
  return out;
}

// Tyngdekraften slipper gradvis taket over skyene
const VEKT = [[105.5, 1], [109.5, 0.55], [125, 0.55], [128, 1], [211, 1], [214, 0.62], [230, 0.62], [234, 0.66]].map(([y, k]) => [Y(y), k]);
const UTE = Y(66), SNU = Y(189), ROM = Y(229);
export const grav = (y) => { if (y <= VEKT[0][0]) return P.G; for (let i = 1; i < VEKT.length; i++) if (y < VEKT[i][0]) { const [a, p] = VEKT[i - 1], [b, q] = VEKT[i]; return P.G * (p + ((q - p) * (y - a)) / (b - a)); } return P.G * VEKT.at(-1)[1]; };

const _m = { x: 0, y: 0, a: 0 };

const MER = ['sistX', 'rull', 'vk', 'oppe', 'rd', 'bak', 'moving', 'soonT']; // småting som også må overleve en lagring
export class Sim {
  constructor(level) {
    this.level = level;
    this.shapes = level.shapes;
    this.pegs = level.pegs;
    this.magnets = level.magnets || []; level.shapes.forEach((q, i) => { if (q.mag !== undefined) this.magnets[q.mag].sid = i; });
    this.winds = level.winds || []; this.spools = level.spools || []; this.gates = level.shapes.filter((s) => s.gate !== undefined); this.easy = false;
    this.buttons = level.buttons || []; this.portals = level.portals || []; this.dev = level.shapes.filter((s) => s.knapp !== undefined || s.takt !== undefined || s.smell || s.felle); this.brutt = {}; this.knak = {}; this.stansere = level.shapes.filter((s) => s.stanse !== undefined); this.gun = (level.magnets || []).find((m) => m.gun); this.takt = 0; this.oppned = false; this.lit = {}; this.half = null; this.passed = new Set(); this.locks = level.shapes.filter((s) => s.luke);
    this.snu = level.snu || []; this.planeter = level.shapes.filter((s) => s.planet); this.bobler = level.bobler || []; this.tagger = level.tagger || []; this.bilder = level.bilder || []; this.tent = {}; this.bo = null; this.bobT = this.bobler.map(() => 0); this.rundt = 0; this.antall = 25;
    this.prepare();
    this.pegState = this.pegs.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, timer: 0, gone: 0 }));
    this.events = [];
    this.got = new Set(); this.found = new Set(); this.rekord = 0; // høyeste sted du har hatt feste
    this.input = { x: 0, y: 0, jump: false, del: false };
    this.p = { x: 0, y: 0, vx: 0, vy: 0 };
    this.vis = { x: 0, y: 0, s: 1, vs: 0, ang: UP, drop: 0 };
    this.reset(level.start.x, level.start.y);
  }

  prepare() {
    this.buckets = new Map();
    this.shapes.forEach((s, i) => {
      s.id = i;
      s.m = MAT[s.mat];
      if (s.verts) { s.w = s.verts.map((v) => [v[0], v[1]]); s.n = s.verts.map(() => [0, 0]); }
      s.pose = { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, t: -1 };
      const c = s.motion?.c || [0, 0];
      let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
      const pts = s.verts || [[s.x - s.r, s.y - s.r], [s.x + s.r, s.y + s.r]];
      s.bb0 = Math.min(...pts.map((q) => q[1])); if (s.motion) {
        const R = s.verts ? Math.max(...s.verts.map((v) => hyp(v[0] - c[0], v[1] - c[1]))) : hyp(s.x - c[0], s.y - c[1]) + s.r;
        x0 = c[0] - R; x1 = c[0] + R; y0 = c[1] - R; y1 = c[1] + R;
      } else for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      if (s.motion?.dx !== undefined) { const m = s.motion, dx = Math.abs(m.dx), dy = Math.abs(m.dy); x0 -= dx; x1 += dx; y0 -= dy; y1 += dy; } s.bb = [x0, y0, x1, y1];
      for (let b = Math.floor((y0 - 0.6) / 2); b <= Math.floor((y1 + 0.6) / 2); b++) {
        if (!this.buckets.has(b)) this.buckets.set(b, []);
        this.buckets.get(b).push(s);
      }
      this.place(s, 0);
    });
  }

  place(s, t) {
    const p = s.pose;
    if (p.t === t) return;
    p.t = t;
    if (s.motion || !s.placed) {
      const m = s.motion;
      const c = m?.c || [0, 0];
      if (m) {
        motionAt(m, t + 1e-3, _m); const nx = _m.x, ny = _m.y, na = _m.a;
        motionAt(m, t, _m);
        p.vx = (nx - _m.x) * 1e3; p.vy = (ny - _m.y) * 1e3; p.va = (na - _m.a) * 1e3;
        p.x = _m.x; p.y = _m.y; p.a = _m.a;
      }
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      if (s.verts) {
        const n = s.verts.length;
        for (let i = 0; i < n; i++) {
          const dx = s.verts[i][0] - c[0], dy = s.verts[i][1] - c[1];
          s.w[i][0] = c[0] + p.x + dx * ca - dy * sa;
          s.w[i][1] = c[1] + p.y + dx * sa + dy * ca;
        }
        for (let i = 0; i < n; i++) {
          const a = s.w[i], b = s.w[(i + 1) % n];
          const l = hyp(b[0] - a[0], b[1] - a[1]) || 1;
          s.n[i][0] = (b[1] - a[1]) / l; s.n[i][1] = -(b[0] - a[0]) / l;
        }
      } else {
        const dx = s.x - c[0], dy = s.y - c[1];
        s.cx = c[0] + p.x + dx * ca - dy * sa; s.cy = c[1] + p.y + dx * sa + dy * ca;
      }
      s.placed = true;
    }
  }

  motionAngle(m) { return motionAt(m, this.t, _m).a; }

  velAt(s, x, y, out) {
    const m = s.motion;
    if (!m) { out[0] = 0; out[1] = 0; return out; }
    const p = s.pose;
    out[0] = p.vx - p.va * (y - m.c[1] - p.y); out[1] = p.vy + p.va * (x - m.c[0] - p.x);
    return out;
  }

  pegPos(i, t, out) {
    const g = this.pegs[i], st = this.pegState[i];
    if (g.motion) {
      motionAt(g.motion, t, _m);
      const c = g.motion.c || [g.x, g.y];
      const dx = g.x - c[0], dy = g.y - c[1], ca = Math.cos(_m.a), sa = Math.sin(_m.a);
      out[0] = c[0] + _m.x + dx * ca - dy * sa; out[1] = c[1] + _m.y + dx * sa + dy * ca;
      if (g.kind === 'gaas') { out[0] += st.x; out[1] += st.y; }
    } else { out[0] = g.x + st.x; out[1] = g.y + st.y; }
    return out;
  }

  reset(x, y) {
    this.t = 0;
    Object.assign(this.p, { x, y, vx: 0, vy: 0, glid: -9, gnx: 0 });
    this.grip = null; // { kind, shape|peg, lx, ly, lnx, lny }
    this.n = [0, 1]; // flaten vi sitter på
    this.charge = 0; this.charging = false; this.ang = UP; this.friT = -9;
    this.jh = false; this.kicks = 1; this.lastG = null; this.lastT = -9; this.touchT = -9;
    this.axis = UP; this.moving = 0; this.press = 0; this.lastS = -9; this.onSecret = null; this.tack = 1; this.pressT = this.prevT = this.soonT = this.flungT = -9; this.top = y; this.used = {}; this.sq = this.knust = null; this.sling = null; this.spoolT = -9; this.lastSpool = -1; this.pads = {}; this.padTop = -99; this.ports();
    this.pipe = null; this.slukt = false; this.done = false; this.feather = false; this.featherT = 0; this.landed = false;
    this.tent = {}; this.bo = null; this.bobT.fill(0); this.rundt = 0;
    this.half = null; this.takt = 0; this.oppned = false; this.lit = {}; this.brutt = {}; this.knak = {}; this.glimt = {}; this.dh = this.yh = false; this.sailT = P.SEIL; this.p.sail = 0; this.passed.clear(); for (const s of this.locks) s.off = false; for (const s of this.dev) s.off = !this.solid(s);
    this.air = 0; this.still = 0;
    this.shape();
  }

  save() {
    return {
      tent: { ...this.tent }, bo: this.bo ? { ...this.bo } : null, bobT: [...this.bobT], friT: this.friT, t: this.t, p: { ...this.p }, n: [...this.n], charge: this.charge, charging: this.charging, ang: this.ang, jh: this.jh, kicks: this.kicks,
      rt: this.rt, mer: Object.fromEntries(MER.map((k) => [k, this[k]])), lastG: this.lastG, lastT: this.lastT, touchT: this.touchT, axis: this.axis, air: this.air, still: this.still,
      flungT: this.flungT, top: this.top, used: { ...this.used }, sling: this.sling ? { ...this.sling } : null, spoolT: this.spoolT, lastSpool: this.lastSpool, pads: { ...this.pads }, padTop: this.padTop, shut: this.gates.map((g) => !g.off), sq: this.sq ? { ...this.sq } : null, grip: this.grip ? { ...this.grip } : null, pipe: this.pipe ? { ...this.pipe } : null, done: this.done,
      pegs: this.pegState.map((p, i) => [i, { ...p }]).filter((e) => e[1].x || e[1].y || e[1].timer || e[1].gone || e[1].vx || e[1].vy),
      got: [...this.got], found: [...this.found], rekord: this.rekord, tack: this.tack,
      half: this.half ? { ...this.half, g: { ...this.half.g } } : null, takt: this.takt, oppned: this.oppned, brutt: { ...this.brutt }, knak: { ...this.knak }, lit: { ...this.lit }, sailT: this.sailT, yh: this.yh, dh: this.dh, pressT: this.pressT, prevT: this.prevT, passed: [...this.passed], off: this.dev.map((s) => !!s.off),
    };
  }

  load(s) { this.slukt = false;
    for (const k of ['t', 'charge', 'charging', 'ang', 'jh', 'kicks', 'lastG', 'lastT', 'touchT', 'axis', 'air', 'still', 'done']) this[k] = s[k];
    this.tent = { ...s.tent }; this.bo = s.bo ? { ...s.bo } : null; this.bobT = this.bobler.map((_, i) => s.bobT?.[i] || 0);
    this.feather = false; this.n = [...s.n]; this.friT = s.friT ?? -9;
    Object.assign(this.p, s.p); this.moving = 0;
    this.grip = s.grip ? { ...s.grip } : null; this.pipe = s.pipe ? { ...s.pipe } : null;
    for (const p of this.pegState) { p.x = p.y = p.vx = p.vy = p.timer = p.gone = 0; }
    for (const [i, p] of s.pegs) if (this.pegState[i]) Object.assign(this.pegState[i], p);
    this.got = new Set(s.got); this.found = new Set(s.found); this.rekord = s.rekord ?? s.p?.y ?? 0; this.tack = s.tack ?? 1; this.pressT = this.prevT = this.soonT = -9; this.used = { ...s.used }; this.rt = s.rt || 0; this.top = s.top ?? s.p?.y ?? 0; this.flungT = s.flungT ?? -9; this.sq = s.sq ? { ...s.sq } : null; this.sling = s.sling ? { ...s.sling } : null; this.spoolT = s.spoolT ?? -9; this.lastSpool = s.lastSpool ?? -1; this.pads = { ...s.pads }; this.padTop = s.padTop ?? -99; this.gates.forEach((g, i) => { g.off = !(this.easy && s.shut?.[i]); }); this.press = 0; this.lastS = -9;
    this.half = s.half ? { ...s.half, g: { ...s.half.g } } : null; this.takt = s.takt || 0; this.oppned = !!s.oppned; this.glimt = {}; this.brutt = { ...s.brutt }; this.knak = { ...s.knak }; this.lit = { ...s.lit }; this.sailT = s.sailT ?? P.SEIL; this.yh = !!s.yh; this.dh = !!s.dh; this.pressT = s.pressT ?? this.pressT; this.prevT = s.prevT ?? this.prevT; this.passed = new Set(s.passed); for (const q of this.locks) if (q.rist) q.off = !this.easy && this.passed.has(q.id); this.dev.forEach((d, i) => { d.off = s.off ? s.off[i] : !this.solid(d); });
    if (s.mer) for (const k of MER) if (s.mer[k] !== undefined && s.mer[k] !== null) this[k] = s.mer[k];
    this.events.length = 0;
    this.shape();
  }

  get cx() { return this.p.x; }
  get cy() { return this.p.y; }
  // Halve deg har ikke kropp nok til å sprette i lufta
  // Tolv fjær gir ett luftsprett til
  get maxKicks() { return this.half ? 0 : this.got.size >= 12 ? 2 : 1; }

  // --- Tyngden ----------------------------------------------------------------------
  // Som regel rett ned. I nordlyset kan den snu, og mellom planetene trekker den nærmeste
  // Platene i nordlyset setter retningen for hele området. Den varer til neste plate, eller til du er ute av området
  felt(e, t, out = [0, 0]) {
    const G = grav(e.y); out[0] = 0; out[1] = -G;
    if (e.y > SNU) if (this.oppned) for (const q of this.snu) if (e.y > q.y0 && e.y < q.y1) { out[1] = G; return out; }
    if (e.y > ROM) { let best = 0; for (const q of this.planeter) { if (this.sover(q)) continue; this.place(q, t); const dx = q.cx - e.x, dy = q.cy - e.y, d = hyp(dx, dy); if (d > q.r + q.rekk) continue; const k = 15 * (q.r / Math.max(q.r, d)) ** 0.9 * clamp((q.r + q.rekk - d) / 0.8, 0, 1); if (k > best) { best = k; out[0] = (dx / d) * k; out[1] = (dy / d) * k - G * 0.5; } } }
    return out;
  }
  sover(q) { return q.trekk !== undefined && this.lit[q.trekk] > 0 === !!q.av; }
  // Hvor mye flaten du sitter på er et golv her: 1 golv, 0 vegg, -1 tak
  get golv() {
    const g = this.grip; if (g?.kind !== 'surf') return this.n[1]; if (this.shapes[g.shape].planet) return 1;
    if (this.p.y < SNU) return this.n[1]; const f = this.felt(this.p, this.t); return f[1] > 0 && !f[0] ? -this.n[1] : this.n[1];
  }

  // --- Kontakt --------------------------------------------------------------------
  near(e, t, reach, cb) {
    const seen = this.buckets.get(Math.floor(e.y / 2)) || [];
    const m = P.R + reach;
    for (const s of seen) {
      if (s.off || (s.rist && this.half) || e.x < s.bb[0] - m || e.x > s.bb[2] + m || e.y < s.bb[1] - m || e.y > s.bb[3] + m) continue;
      this.place(s, t);
      let d, nx, ny;
      if (s.verts) {
        let best = -Infinity, bi = 0;
        for (let i = 0; i < s.w.length; i++) { const q = (e.x - s.w[i][0]) * s.n[i][0] + (e.y - s.w[i][1]) * s.n[i][1]; if (q > best) { best = q; bi = i; } }
        nx = s.n[bi][0]; ny = s.n[bi][1]; d = best;
        if (best > 0) {
          const a = s.w[bi], b = s.w[(bi + 1) % s.w.length], ex = b[0] - a[0], ey = b[1] - a[1];
          const u = ((e.x - a[0]) * ex + (e.y - a[1]) * ey) / (ex * ex + ey * ey);
          if (u < 0 || u > 1) { const c = u < 0 ? a : b; d = hyp(e.x - c[0], e.y - c[1]); if (d > 1e-6) { nx = (e.x - c[0]) / d; ny = (e.y - c[1]) / d; } }
        }
      } else { const l = hyp(e.x - s.cx, e.y - s.cy) || 1e-6; nx = (e.x - s.cx) / l; ny = (e.y - s.cy) / l; d = l - s.r; }
      if (d < m) cb(s, d - P.R, nx, ny);
    }
  }

  // Ett steg i lufta for en kule e. Brukes både av spillet og av siktelinjen. Returnerer feste hvis den fikk tak.
  fly(e, t, h, steer, dry) {
    const F = this.felt(e, t), G = Math.abs(F[1]); let ax = F[0], ay = F[1]; if (steer && t - (e.glid ?? -9) < 0.06 && steer * e.gnx < 0) steer = 0; // på glatte skråninger kan du ikke styre deg oppover
    if (steer) { if (e.vx * steer < (e.sail ? P.SMAKS : P.AIRMAX)) ax += steer * P.AIR; } else if (!F[0]) ax -= e.vx * 0.5;
    if (this.easy && !this.feather && e.y > UTE - 6 && Math.abs(e.x) > 12.3) ax -= Math.sign(e.x) * 220 * (Math.abs(e.x) - 12.3) + e.vx * 6; // Lett: vinden holder deg over portene
    if (e.sail && e.vy < -P.SFALL) ay += Math.min(75, G + (-P.SFALL - e.vy) * 14);
    for (const m of this.magnets) {
      const s = this.magnetState(m, t); if (!s || (s > 0 && (this.grip?.shape === m.sid || (this.lastG === m.sid && t - this.lastT < 1.4)))) continue; // den du nettopp slapp, får ikke tak i deg igjen med en gang
      const o = this.magPos(m, t), dx = o.x - e.x, dy = o.y - e.y, d = hyp(dx, dy); if (d > m.R || d < 0.01) continue;
      const k = (s * m.F * (1 - d / m.R) ** 1.2) / d; ax += dx * k; ay += dy * k;
    }
    for (const w of this.winds) if (e.x > w.x0 && e.x < w.x1 && e.y > w.y0 && e.y < w.y1) {
      if (!w.opp) { ax += (e.sail ? 2.4 : 1.3) * this.windState(w, t) * (w.vx - e.vx); continue; }
      if (w.knapp !== undefined && !this.lit[w.knapp]) continue;
      if (e.sail) ay = 5 * (w.vy * clamp((w.y1 - e.y) / 1.6, 0, 1) - e.vy); else ay += 6; // bare den som er flat som et seil, blir med opp
    }
    e.vx += ax * h; e.vy += ay * h; if (e.vy < -P.FALL) e.vy = -P.FALL; if (e.y > SNU && e.vy > 16) e.vy = 16;
    e.x += e.vx * h; e.y += e.vy * h;
    this.warp(e, t, dry);
    if (e.y > UTE + 1 && Math.abs(e.x) > 11.4) { e.x = Math.sign(e.x) * 11.4; e.vx *= -0.3; }
    const q = [0, 0];
    for (let i = 0; i < this.pegs.length; i++) {
      const g = this.pegs[i];
      if (Math.abs(g.y - e.y) > 5 || this.pegState[i].gone > 0 || (this.lastG === -1 - i && t - this.lastT < 0.32)) continue;
      this.pegPos(i, t, q);
      if (hyp(q[0] - e.x, q[1] - e.y) >= P.PEG_D) continue;
      if (hyp(e.vx, e.vy) < P.RIV) return { kind: 'peg', peg: i };
      if (e.vy < 0 && !dry) { this.lastG = -1 - i; this.lastT = t; e.vx *= 0.7; e.vy *= 0.62; this.events.push({ k: 'riv', x: e.x, y: e.y }); }
    }
    let hit = null; const v = [0, 0];
    this.near(e, t, 0, (s, d, nx, ny) => {
      if (hit || d >= 0) return;
      this.velAt(s, e.x, e.y, v);
      const vn = (e.vx - v[0]) * nx + (e.vy - v[1]) * ny;
      const fest = s.m.grip || (s.topp && ny > 0.95), slam = fest && s.mat !== 'reir' && -vn > P.SLAM; if (s.felle && slam && ny > 0.5 && !dry) { this.brast(s.id); s.off = true; e.vy *= 0.7; return; } // topp: glatt under og på sidene, men et golv å stå på
      if (fest && !slam && vn < 0.5 && !(this.lastG === s.id && t - this.lastT < 0.12) && !(s.motion && t - this.friT < 0.14)) { hit = this.hold(e, s, d, nx, ny); return; }
      e.x -= nx * d; e.y -= ny * d;
      if (!fest && s.mat !== 'gummi' && ny > 0.1 && Math.abs(nx) > 0.1) { e.glid = t; e.gnx = nx; }
      if (!dry && s.mat === 'gummi') { this.touchT = t; this.tn = [nx, ny]; } // bare trampoliner tilgir et sent trykk. Glatte vegger gir ingenting
      if (vn >= 0) return;
      let r = -vn > 1.5 ? s.m.e : 0;
      let q = null;
      if (slam) { r = Math.min(0.46, 8 / -vn); e.gummi = true; if (dry) e.klask = ny; else { q = { T: 0.075, D: 0, slam: true, t0: t, fall: this.top - e.y }; this.events.push({ k: 'klask', v: -vn, x: e.x, y: e.y, nx, ny, mat: s.mat }); } }
      else if (s.mat === 'gummi') { // trampolin: jo høyere fall, jo høyere sprett
        const up = ny > 0.25, n = this.pads[s.id] || 0, out = up ? this.fling(-vn, n, e.y) : 7; r = out / -vn; e.gummi = true;
        if (!dry) { this.kicks = this.maxKicks; this.sailT = P.SEIL; e.sail = 0; }
        if (!dry && up) {
          const k = clamp((out - 8) / 22, 0, 1), high = s.verts ? s.bb[3] - s.bb[1] : s.r; this.pads[s.id] = n + 1; if (!n) this.padTop = Math.max(this.padTop, e.y + out * out / (2 * P.G));
          q = { T: 0.1 + 0.07 * k, D: Math.min(0.14 + 0.42 * k, high * 0.6), high, n, k }; this.events.push({ k: 'treff', v: -vn, s: k, x: e.x, y: e.y, nx, ny, id: s.id });
        } else if (!dry) { this.vis.vs -= 8; this.events.push({ k: 'gummi', v: -vn, out, x: e.x, y: e.y, nx, ny, id: s.id, n, up, pf: false }); }
      }
      else if (!dry && -vn > 1.8) this.events.push({ k: 'hit', v: -vn, x: e.x, y: e.y, nx, ny, mat: s.mat, rist: !!s.rist });
      const j = -vn * (1 + r), vt = -(e.vx - v[0]) * ny + (e.vy - v[1]) * nx, jt = clamp(-vt, -s.m.mu * j, s.m.mu * j);
      e.vx += nx * j - ny * jt; e.vy += ny * j + nx * jt;
      if (q) { this.sq = { ...q, t: 0, x: e.x, y: e.y, vx: e.vx, vy: e.vy, nx, ny, id: s.id, v: -vn, out: r * -vn, s0: this.vis.s }; hit = q; }
    });
    return hit === null || hit.kind ? hit : null;
  }

  // Farten ut av en trampolin: første gang forsterkes fallet, siden holder du høyden
  fling(v, n, y) { return clamp(n ? Math.min(v, Math.sqrt(2 * P.G * Math.max(0, this.padTop - y))) : v * P.TRAMP + 0.5, P.TMIN, P.TMAX); }

  // Ett rent trykk idet du treffer. Hamring teller ikke
  saved(q) { return q.ny > 0.5 && this.pressT > q.t0 - P.RTID && this.pressT - this.prevT > 0.35; }

  // Klemt mot flaten: ned, stopp, opp. Trykk mens du er flat, så skyter du hardere fra
  stepSquish(h) {
    const q = this.sq, p = this.p; q.t += h; if (q.slam && !q.redd && this.saved(q)) { q.redd = true; q.T = 0.12; } const c = Math.min(1, q.t / q.T); q.c = c < 0.4 ? Math.sin((c / 0.4) * UP) : 1 - Math.max(0, (c - 0.55) / 0.45) ** 2;
    p.x = q.x - q.nx * q.D * q.c; p.y = q.y - q.ny * q.D * q.c; p.vx = p.vy = 0; if (c < 1) return;
    this.sq = null; p.x = q.x; p.y = q.y; p.vx = q.vx; p.vy = q.vy; this.touchT = this.t; this.tn = [q.nx, q.ny]; this.axis = Math.atan2(p.vy, p.vx); this.air = 0;
    if (q.redd) { // hele fallet snus, minus litt
      const v = Math.sqrt(2 * P.G * P.REDD * q.fall); p.vx = clamp(p.vx, -2, 2) + this.input.x * 2.5; p.vy = v; this.axis = Math.atan2(v, p.vx); if (q.fall > 10) this.kicks = this.maxKicks; // under ti meter ville luftspretten gitt mer enn du falt
      this.vis.vs = 26; this.touchT = -9; this.flungT = this.t; this.events.push({ k: 'reddet', v, fall: q.fall, x: p.x, y: p.y, nx: q.nx, ny: q.ny }); return;
    }
    if (q.slam && q.fall > P.KNUS && q.ny > 0.6 && !this.shapes[q.id].motion) { // i knas: du blir liggende der du traff til alle bitene er hjemme
      p.vx = p.vy = 0; this.stick(this.hold(p, this.shapes[q.id], 0, q.nx, q.ny)); const k = clamp((q.fall - P.KNUS) / 45, 0, 1); this.knust = { t: 0, T: 1.9 + 0.7 * k, fall: q.fall, k, fart: 1 }; this.events.push({ k: 'knust', f: k, fall: q.fall, x: p.x, y: p.y, nx: q.nx, ny: q.ny }); return;
    }
    if (q.slam) { this.vis.vs = 9; return; }
    const pf = this.pressT > this.t - q.T - 0.1, add = pf && !q.n ? Math.min(P.TMAX - q.out, q.v * P.PERFEKT) : 0; if (add) this.padTop = Math.max(this.padTop, p.y + (q.out + add) ** 2 / (2 * P.G)); p.vx += q.nx * add; p.vy += q.ny * add;
    this.vis.vs = 13 + 13 * q.k; this.touchT = -9; this.flungT = this.t; this.events.push({ k: 'gummi', v: q.v, out: q.out + add, x: p.x, y: p.y, nx: q.nx, ny: q.ny, id: q.id, n: q.n, up: true, pf });
  }

  // Samler deg. Et trykk mens du ligger der, og det går fortere
  stepKnust(h, press) {
    const K = this.knust; this.charging = false; this.tack = 1; if (K.presset && !this.shapes[this.grip.shape]?.belte) { K.presset = false; K.T = K.t + 1.2; } if (!K.presset && K.t > 0.4 && (press || (this.input.x && K.t > 0.8)) && K.fart === 1) { K.fart = 1.5; K.t = Math.max(K.t, K.T - 0.95); }
    K.t += h * K.fart; if (K.t < K.T) return; this.knust = null; this.vis.vs += 3; this.events.push({ k: 'samlet', x: this.p.x, y: this.p.y });
  }

  hold(e, s, d, nx, ny) {
    const p = s.pose, c = s.motion?.c || [0, 0], wx = e.x - nx * d - c[0] - p.x, wy = e.y - ny * d - c[1] - p.y, ca = Math.cos(-p.a), sa = Math.sin(-p.a);
    return { kind: 'surf', shape: s.id, lx: wx * ca - wy * sa, ly: wx * sa + wy * ca, lnx: nx * ca - ny * sa, lny: nx * sa + ny * ca };
  }

  // Hvor et feste er nå. Gir punktet og normalen
  spot(g, out) {
    if (g.kind === 'peg') { this.pegPos(g.peg, this.t, out); out[2] = 0; out[3] = 1; return out; }
    const s = this.shapes[g.shape]; this.place(s, this.t); const o = s.pose, c = s.motion?.c || [0, 0], ca = Math.cos(o.a), sa = Math.sin(o.a);
    out[0] = c[0] + o.x + g.lx * ca - g.ly * sa; out[1] = c[1] + o.y + g.lx * sa + g.ly * ca; out[2] = g.lnx * ca - g.lny * sa; out[3] = g.lnx * sa + g.lny * ca; return out;
  }

  anchor() {
    const g = this.grip, p = this.p;
    if (g.kind === 'peg') { const q = [0, 0]; this.pegPos(g.peg, this.t, q); p.x = q[0]; p.y = q[1]; this.n = [0, 1]; return; }
    const s = this.shapes[g.shape]; this.place(s, this.t);
    const o = s.pose, c = s.motion?.c || [0, 0], ca = Math.cos(o.a), sa = Math.sin(o.a);
    p.x = c[0] + o.x + g.lx * ca - g.ly * sa; p.y = c[1] + o.y + g.lx * sa + g.ly * ca;
    this.n = [g.lnx * ca - g.lny * sa, g.lnx * sa + g.lny * ca];
  }

  stick(g) {
    const p = this.p, v = hyp(p.vx, p.vy);
    if (g.kind === 'peg' || g.shape !== this.lastG) this.tack = 1; // ny flate, nytt tak
    if (g.kind === 'peg' && this.pegs[g.peg].kind === 'stjerne') this.tenn(g.peg);
    this.grip = g; this.pads = {}; this.used = {}; this.padTop = -99; this.kicks = this.maxKicks; this.sailT = P.SEIL; p.sail = 0; this.charge = 0; this.charging = false;
    const what = g.kind === 'peg' ? this.pegs[g.peg].kind : this.shapes[g.shape].mat;
    this.events.push({ k: 'grip', x: p.x, y: p.y, v, what, peg: g.peg });
    if (g.kind === 'peg') { const st = this.pegState[g.peg], k = this.pegs[g.peg].kind; if (k === 'ledning' || k === 'ballong') { st.vx += p.vx * 0.35; st.vy += p.vy * 0.35; } }
    this.anchor();
    this.vis.vs -= Math.min(14, v * 0.9); // splæsj
    p.vx = p.vy = 0;
  }

  letGo(why) {
    const g = this.grip; if (!g) return;
    this.lastG = g.kind === 'peg' ? -1 - g.peg : g.shape; this.lastT = this.t;
    this.grip = null; this.charging = false; this.charge = 0; this.air = 0;
    this.events.push({ k: 'slipp', why, x: this.p.x, y: this.p.y });
  }

  wobble(a) { this.vis.vs += a * 16; }

  // Retningen et hopp starter i: bort fra flaten, helst oppover, vippet av A/D
  startAngle() {
    const { x, y } = this.input, [nx, ny] = this.n;
    if (this.grip.kind === 'peg') return x || y < 0 ? Math.atan2(y < 0 ? -0.6 : 1.6, x) : UP;
    if (this.grip.kind === 'surf' && this.shapes[this.grip.shape].planet) return Math.atan2(ny, nx) - x * 0.42 * (ny < -0.3 ? -1 : 1);
    if (ny < -0.5) return Math.atan2(ny, nx + x * 0.7);
    const a = Math.atan2(ny + 0.9, nx * 1.1);
    return ny > 0.5 ? a - x * 0.42 : a;
  }

  // Hold vinkelen unna flaten vi sitter på
  legal(a) {
    if (this.grip?.kind !== 'surf') return a;
    const na = Math.atan2(this.n[1], this.n[0]), d = Math.atan2(Math.sin(a - na), Math.cos(a - na));
    return na + clamp(d, -1.42, 1.42);
  }

  // Klemt mellom tannhjul: er veien sperret av noe som beveger seg, brukes nærmeste retning som er fri
  utvei(a, v) {
    const g = this.grip; if (g?.kind !== 'surf' || !this.shapes[g.shape].motion) return a;
    const p = this.p, l0 = this.lastG, t0 = this.lastT, f0 = this.friT; this.lastG = g.shape; this.lastT = this.friT = this.t; let best = a, far = 0;
    const kast = (b) => { const e = { x: p.x, y: p.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, sail: 0 }; let m = 0; for (let i = 1; i <= 40; i++) { const hit = this.fly(e, this.t + i * P.H, P.H, 0, true); m = Math.max(m, hyp(e.x - p.x, e.y - p.y)); if (hit) break; } return m; }, need = Math.min(1.1, v * 0.1);
    for (let i = 0; i < 19; i++) { const b = a + Math.ceil(i / 2) * 0.17 * (i % 2 ? 1 : -1), m = kast(b); if (m > far + 0.01) { far = m; best = b; } if (m >= need) { best = b; break; } }
    this.lastG = l0; this.lastT = t0; this.friT = f0; return best;
  }

  power() { return P.VMIN + (P.VMAX - P.VMIN) * this.charge; }

  // --- Slyngen ---------------------------------------------------------------------
  // Tre faser. 0: halve deg flyr mot snella. 1: den sitter, tråden rykker deg opp, du svinger og strekker deg bakover.
  // 2: du slipper, og tråden river deg gjennom. Retningen er alltid fra deg mot snella.
  spoolPos(i, t, out) {
    const g = this.spools[i]; if (!g.motion) { out[0] = g.x; out[1] = g.y; return out; }
    motionAt(g.motion, t, _m); const c = g.motion.c || [g.x, g.y], dx = g.x - c[0], dy = g.y - c[1], ca = Math.cos(_m.a), sa = Math.sin(_m.a);
    out[0] = c[0] + _m.x + dx * ca - dy * sa; out[1] = c[1] + _m.y + dx * sa + dy * ca; return out;
  }

  // Er kula inne i noe her? k: hvor dypt den må stikke
  inside(x, y, k = 0.03) { let hit = false; this.near({ x, y }, this.t, 0, (s, d) => { if (d < -k && !s.mag) hit = true; }); return hit; }

  // Beste snelle innen kastehold, med fri bane. Holder du en retning, foretrekkes den
  reach(late = false) {
    let best = -1, low = 99; const q = [0, 0], p = this.p, x = this.input.x;
    if (!this.noSling && (late || !this.half)) for (let i = 0; i < this.spools.length; i++) {
      if (Math.abs(this.spools[i].y - p.y) > 9 || (i === this.lastSpool && this.t - this.spoolT < 0.4)) continue;
      this.spoolPos(i, this.t, q); const dx = q[0] - p.x, dy = q[1] - p.y, l = hyp(dx, dy); if (l > (this.grip ? P.NAAB : P.NAA)) continue;
      const score = l - (dx * x) * 0.4; if (score >= low) continue;
      let free = true; for (let k = 0.45; k < l - 0.3 && free; k += 0.22) free = !this.inside(p.x + (dx / l) * k, p.y + (dy / l) * k, 0.16);
      if (free) { low = score; best = i; }
    }
    return best;
  }

  // Snella du griper når du trykker fra gulvet. Holder du ned, eller retningen vekk fra den, hopper du som vanlig
  bakkesnelle() {
    if (this.grip?.kind !== 'surf' || this.golv < 0.5 || this.half || this.knust || this.charging || this.input.y < 0) return -1;
    const i = this.reach(); if (i < 0) return -1; const q = this.spoolPos(i, this.t, [0, 0]), dx = q[0] - this.p.x; return q[1] < this.p.y + 1 || (this.input.x && this.input.x * dx < -0.2) ? -1 : i;
  }

  throwHalf(i) {
    const p = this.p, q = this.spoolPos(i, this.t, [0, 0]), l = hyp(q[0] - p.x, q[1] - p.y);
    this.sling = { id: i, ph: 0, t: 0, T: Math.max(0.07, l / P.KAST), L: l, u: 0, w: 0, vin: hyp(p.vx, p.vy), V: 0, v: 0 }; this.charge = 0; this.charging = false; this.ang = Math.atan2(q[1] - p.y, q[0] - p.x);
    this.events.push({ k: 'kast', x: p.x, y: p.y, a: this.ang, l, id: i });
  }

  // Samme snelle om igjen uten feste imellom: full lading gir like mye som det beste derfra, aldri mer. Et svakt første slyng låser deg ikke fast
  slingV() {
    const S = this.sling, best = this.used[S.id], c = this.charge ** 1.3, v = Math.min(P.STOPP, P.SVMIN + (P.SVMAX - P.SVMIN) * c + P.SMOM * Math.max(0, S.vin - 5)); if (best === undefined) return v;
    const tak = Math.max(P.SVMAX, best); return Math.min(tak, Math.max(v, P.SVMIN + (tak - P.SVMIN) * c));
  }

  endSling(why) { const S = this.sling; this.sling = null; this.lastSpool = S.id; this.spoolT = this.t; this.charging = false; this.charge = 0; this.air = 0; if (why) this.events.push({ k: 'slipp', why, x: this.p.x, y: this.p.y }); }

  stepSling(h) {
    const S = this.sling, p = this.p, i = this.input, q = this.spoolPos(S.id, this.t, [0, 0]); S.t += h;
    if (S.ph === 0) { // kroppen flyr videre mens halvdelen er på vei
      const g = this.fly(p, this.t, h, i.x, false); if (g || this.sq) { this.endSling(); if (g) this.stick(g); return; }
      const dx = q[0] - p.x, dy = q[1] - p.y; S.L = hyp(dx, dy); this.ang = Math.atan2(dy, dx); if (S.t < S.T) return;
      const c = Math.cos(this.ang), s = Math.sin(this.ang);
      S.ph = 1; S.t = 0; S.u = -(p.vx * c + p.vy * s); S.w = clamp((p.vx * s - p.vy * c) / Math.max(1, S.L), -5, 5); S.vin = Math.max(S.vin, hyp(p.vx, p.vy)); this.kicks = this.maxKicks; this.charging = true;
      this.events.push({ k: 'fest', x: q[0], y: q[1], a: this.ang, v: S.vin, l: S.L, id: S.id }); return;
    }
    if (S.ph === 1) {
      // Slyngen peker alltid oppover: fester du deg ovenfra, svinger du rundt og under snella før du kan sikte eller slippe
      const off = Math.atan2(Math.sin(this.ang - UP), Math.cos(this.ang - UP)), opp = Math.abs(off) <= P.SVIFTE + 0.02 && !(S.snur && Math.abs(off) > 0.1 && !i.x); if (!opp) S.snur = true; else if (S.snur) S.snur = false; // uten styring ender svingen rett under snella, ellers går neste slyng til siden
      const grense = i.x ? P.SVIFTE : 0.06;
      if (i.jump) this.charge = Math.min(1, this.charge + h / P.SLAD);
      else if (S.t > 0.03 && opp) { S.ph = 2; S.t = 0; S.V = this.slingV(); S.v = S.V * 0.2; this.charging = false; this.events.push({ k: 'slipp2', x: p.x, y: p.y, c: this.charge, a: this.ang }); return; }
      if (S.t > P.SHOLD) { p.vx = Math.sin(this.ang) * S.w * S.L; p.vy = -Math.cos(this.ang) * S.w * S.L; this.endSling('siger'); return; }
      // pendel med styring på vinkelen, strikk på lengden
      if (!opp) { const sd = off < 0 ? -1 : 1; S.w = 0; this.ang -= sd * Math.min(13 * h, Math.max(0, Math.abs(off) - grense)); S.L += (0.62 - S.L) * Math.min(1, 14 * h); S.u = 0; p.x = q[0] - Math.cos(this.ang) * S.L; p.y = q[1] - Math.sin(this.ang) * S.L; p.vx = p.vy = 0; return; }
      let turn = -i.x * 17; if (i.y > 0) turn -= clamp(off * 26, -17, 17); if (i.y < 0) turn += 17 * (off < 0 ? -1 : 1);
      S.w += (turn - Math.sin(off) * 1.6 - S.w * 6.5) * h; const L0 = 0.95 + 1.75 * this.charge ** 0.8; S.u += ((L0 - S.L) * 120 - S.u * 13) * h;
      let a = this.ang + S.w * h, L = clamp(S.L + S.u * h, Math.min(0.5, S.L), Math.max(P.NAA + 0.6, S.L)); const at = (b, l) => this.inside(q[0] - Math.cos(b) * l, q[1] - Math.sin(b) * l);
      if (at(a, L)) { if (!at(this.ang, L)) { a = this.ang; S.w *= -0.3; } else { L = Math.max(0.5, S.L - 11 * h); S.u = 0; if (!at(a, L)) S.w *= 0.9; } }
      const d = Math.atan2(Math.sin(a - UP), Math.cos(a - UP)); if (Math.abs(d) > P.SVIFTE) { a = UP + clamp(d, -P.SVIFTE, P.SVIFTE); S.w = 0; }
      this.ang = a; S.L = L;
    } else {
      S.v = Math.min(S.V, S.v + S.V * 11 * h); S.L -= S.v * h; const c = Math.cos(this.ang), s = Math.sin(this.ang);
      if (S.L <= 0) {
        const r = this.spoolPos(S.id, this.t - 0.01, [0, 0]); p.x = q[0]; p.y = q[1]; p.vx = c * S.V + (q[0] - r[0]) * 60; p.vy = s * S.V + (q[1] - r[1]) * 60;
        this.used[S.id] = Math.max(this.used[S.id] ?? 0, S.V); this.padTop = Math.max(this.padTop, p.y + Math.max(0, p.vy) ** 2 / (2 * P.G)); this.endSling(); this.flungT = this.t; this.axis = this.ang; this.touchT = -9; this.vis.ang = this.ang; this.vis.drop = 0; this.vis.vs = 6 + S.V * 0.35;
        this.events.push({ k: 'slynget', x: p.x, y: p.y, a: this.ang, v: S.V, id: S.id }); return;
      }
      if (this.inside(q[0] - c * S.L, q[1] - s * S.L, 0.1)) { p.vx = c * S.v; p.vy = s * S.v; this.endSling('stopp'); return; }
    }
    const x = q[0] - Math.cos(this.ang) * S.L, y = q[1] - Math.sin(this.ang) * S.L; p.vx = (x - p.x) / h; p.vy = (y - p.y) / h; p.x = x; p.y = y;
  }

  // Hvor mye av taket som er igjen, 1 til 0. Null (null) når det ikke går ut
  left() {
    const g = this.grip; if (this.p.sail) return this.sailT / P.SEIL; if (this.sling) return this.sling.ph === 1 ? 1 - this.sling.t / P.SHOLD : null;
    if (this.bo) return 1 - this.bo.t / P.BLIV; if (!g) return null;
    if (g.kind === 'peg') { const k = this.pegs[g.peg]; return k.life ? 1 - this.pegState[g.peg].timer / k.life : null; }
    return this.golv < 0.35 && this.shapes[g.shape].mat !== 'reir' ? this.tack : null;
  }

  // --- Portalene ---------------------------------------------------------------------
  // To og to piper henger sammen. Farten inn er farten ut, bare i en ny retning
  portalAngle(q) { return (q.knapp !== undefined && this.lit[q.knapp] > 0 ? q.a2 : q.a); }
  warp(e, t, dry, crawl) {
    for (const q of this.portals) {
      if (Math.abs(q.y - e.y) > 2) continue; const a = this.portalAngle(q), nx = Math.cos(a), ny = Math.sin(a), dx = e.x - q.x, dy = e.y - q.y, d = dx * nx + dy * ny, s = dx * ny - dy * nx, v = -(e.vx * nx + e.vy * ny);
      if (d > 0.46 || d < -0.5 || Math.abs(s) > q.w || (!crawl && v <= 0.2)) continue;
      const o = this.portals[q.to], b = this.portalAngle(o), ox = Math.cos(b), oy = Math.sin(b), V = Math.max(7, v), k = clamp(-s, -0.4, 0.4), x = e.x, y = e.y;
      e.x = o.x + ox * 0.5 + oy * k; e.y = o.y + oy * 0.5 - ox * k; e.vx = ox * V; e.vy = oy * V; e.sail = 0;
      if (!dry) { this.top = e.y + (e.vy < 0 ? e.vy ** 2 / (2 * P.G) : 0); this.sailT = P.SEIL; this.axis = b; this.events.push({ k: 'portal', x, y, a, x2: e.x, y2: e.y, a2: b, v: V, id: q.id, to: o.id }); }
      return true;
    }
    return false;
  }

  // Hvor godt fuglen flyr til slutt: 0 én fjær, 4 alle sammen
  get grad() { const n = this.antall; return n >= 25 ? 4 : n >= 16 ? 3 : n >= 8 ? 2 : n >= 2 ? 1 : 0; }

  // --- Halvparten, knappene og takten --------------------------------------------------
  // Ligger halvparten et sted, er du lett: ingen slynge og intet luftsprett, men du slipper gjennom rister
  split() {
    const H = this.half, p = this.p;
    if (H) { if (H.st === 'ute') this.callHalf(); return; }
    const g = this.grip; if (this.noHalf || !g || this.charging || (g.kind === 'surf' ? (p.y > SNU ? !this.shapes[g.shape].planet && Math.abs(this.n[1]) < 0.3 : this.n[1] < 0.3) : !['spiker', 'ledning', 'gaas'].includes(this.pegs[g.peg].kind))) { this.events.push({ k: 'ikkedel', x: p.x, y: p.y }); return; }
    this.half = { st: 'ute', g: { ...g }, x: p.x, y: p.y, nx: this.n[0], ny: this.n[1], t: 0, T: 0, fx: 0, fy: 0 }; this.kicks = 0;
    this.events.push({ k: 'del', x: p.x, y: p.y, nx: this.n[0], ny: this.n[1] });
  }
  callHalf(auto = false) { const H = this.half, l = hyp(H.x - this.p.x, H.y - this.p.y); H.st = 'hjem'; H.t = 0; H.T = clamp(l / P.HJEM, 0.24, 0.6); H.fx = H.x; H.fy = H.y; this.events.push({ k: 'kall', x: H.x, y: H.y, l, auto }); }
  stepHalf(h) {
    const H = this.half, p = this.p; H.t += h;
    if (H.st === 'ute') { const q = this.spot(H.g, [0, 0, 0, 1]); H.x = q[0]; H.y = q[1]; H.nx = q[2]; H.ny = q[3]; return; }
    const u = Math.min(1, H.t / H.T), k = u * u * (3 - 2 * u); H.x = H.fx + (p.x - H.fx) * k; H.y = H.fy + (p.y - H.fy) * k; if (u < 1) return;
    this.half = null; if (this.inside(p.x, p.y, -0.2)) { let r = false; this.near(p, this.t, 0, (s) => { if (s.rist) r = true; }); if (r) { this.half = H; return; } } // midt i en rist er det ikke plass til hele deg
    if (!this.grip) this.kicks = this.maxKicks; this.events.push({ k: 'hel', x: p.x, y: p.y, air: !this.grip });
  }
  paaMagnet() { const g = this.grip; return g?.kind === 'surf' && this.magnets.some((m) => m.sid === g.shape && !m.gun && this.magnetState(m) > 0); }
  // Så lenge det går strøm i magneten, sitter du fast i den. Bare den som bryter strømmen, kommer løs
  get fast() { return this.paaMagnet(); }
  holdt() { this.charging = false; this.charge = 0; this.holdtT = this.t; this.wobble(0.9); this.events.push({ k: 'holdt', x: this.p.x, y: this.p.y, nx: this.n[0], ny: this.n[1] }); }
  // Hvor en magnet henger nå. Den på kranen flytter seg
  magPos(m, t = this.t) { if (!m.motion) return m; motionAt(m.motion, t, _m); return { x: m.x + _m.x, y: m.y + _m.y }; }
  solid(s) { if (this.passed.has(s.id)) return false; if (s.felle) return !(this.brutt[s.id] > this.t); if (s.smell) return ![0, 0.3, 0.6, 0.9].some((q) => this.magnetState(this.gun, this.t - q));  if (s.takt !== undefined) return s.takt === this.takt; const on = this.lit[s.knapp] > 0; return s.bro ? on : !on; }
  snu1(b) { const opp = b.opp > 0; if (this.oppned === opp) return; this.oppned = opp; this.events.push({ k: 'snu', opp, x: b.x, y: b.y }); if (this.grip) { this.letGo('snu'); this.p.vx = 0; this.p.vy = opp ? 1.5 : -1.5; } this.sling = this.sling && null; }
  // Knapper holdes nede av deg eller av halvparten. Det de styrer, blir fast først når du ikke står i veien
  devices(h) {
    const p = this.p, H = this.half; if (this.oppned && this.grip && !this.snu.some((q) => p.y > q.y0 - 0.5 && p.y < q.y1)) this.oppned = false;
    for (const b of this.buttons) {
      const on = (H?.st === 'ute' && hyp(H.x - b.x, H.y - b.y) < P.KNAPP) || (this.grip && hyp(p.x - b.x, p.y - b.y) < P.KNAPP), was = this.lit[b.id] || 0;
      this.lit[b.id] = on ? b.hold : Math.max(0, was - h); if (b.opp) { if (on && !was) this.snu1(b); continue; }
      if (!was !== !this.lit[b.id]) this.events.push({ k: 'knapp', id: b.id, on: !was, x: b.x, y: b.y }); else if (!on && was === b.hold && b.hold > 0.5) this.events.push({ k: 'knappslipp', id: b.id });
    }
    for (const b of this.bilder) if (this.lit[b.id] > 0) { this.lit[b.id] = Math.max(0, this.lit[b.id] - h); if (!this.lit[b.id]) this.events.push({ k: 'slukket', id: b.id }); }
    for (let i = 0; i < this.bobT.length; i++) if (this.bobT[i] > 0) this.bobT[i] = Math.max(0, this.bobT[i] - h);
    for (const s of this.locks) if (this.grip && !this.passed.has(s.id) && p.y > s.bb[3] && p.y < s.bb[3] + 9) { this.passed.add(s.id); if (s.rist && !this.easy) s.off = true; this.events.push({ k: 'forbi', id: s.id }); }
    this.morkne(h);
    for (const s of this.dev) {
      const want = this.solid(s); if (want === !s.off) continue;
      if (want) { s.off = false; let hit = false; this.near(p, this.t, 0.02, (q) => { if (q === s) hit = true; }); if (hit) s.off = true; continue; }
      s.off = true; if (this.grip?.kind === 'surf' && this.grip.shape === s.id) this.letGo('borte'); if (H?.st === 'ute' && H.g.kind === 'surf' && H.g.shape === s.id) this.callHalf();
    }
  }
  // Råtne bord bærer deg et halvt sekund, og aldri en hard landing. Ruller du fort nok over, holder de
  morkne(h) {
    const H = this.half, paa = new Set(); if (this.grip?.kind === 'surf' && this.n[1] > 0.5) paa.add(this.grip.shape); if (H?.st === 'ute' && H.g.kind === 'surf' && H.ny > 0.5) paa.add(H.g.shape);
    for (const i of paa) if (this.shapes[i].felle && !this.knak[i]) { this.knak[i] = 1e-6; this.events.push({ k: 'knirk', id: i, x: this.p.x, y: this.p.y }); }
    for (const i in this.knak) { this.knak[i] += paa.has(+i) ? h : -h * 0.6; if (this.knak[i] <= 0) delete this.knak[i]; else if (this.knak[i] > P.RAATE) this.brast(+i); }
  }
  brast(i) { const b = this.shapes[i].bb; delete this.knak[i]; this.brutt[i] = this.t + 4; this.events.push({ k: 'brast', id: i, x: (b[0] + b[2]) / 2, y: b[3], w: b[2] - b[0] }); }
  // --- Bobler -----------------------------------------------------------------------
  // Inni en boble flyter du opp og styrer sakte. Alt den tar borti, sprekker den. Halve deg får en liten boble, og den stiger fortere
  stepBoble(h, press) {
    const B = this.bo, p = this.p, i = this.input, lite = !!this.half, R = lite ? 0.36 : 0.58, opp = lite ? 3.0 : 2.3; B.t += h;
    p.vx += (i.x * 3.4 - p.vx) * 3.5 * h; let mot = opp; if (i.y > 0) mot = opp * 1.35; if (i.y < 0) mot = 0.35; p.vy += (mot - p.vy) * 3.2 * h;
    p.x = clamp(p.x + p.vx * h, -11.2, 11.2); p.y += p.vy * h; let hit = false; this.near(p, this.t, R - P.R, () => { hit = true; });
    for (const [k, g] of this.tagger.entries()) if (Math.abs(g.y - p.y) < 9) { const q = this.taggPos(k, this.t); if (hyp(q[0] - p.x, q[1] - p.y) < g.r + R) hit = true; }
    if (!press && !hit && B.t < P.BLIV) return;
    this.bo = null; this.bobT[B.id] = P.BBORTE; this.kicks = this.maxKicks; this.air = 0; this.events.push({ k: 'blopp', x: p.x, y: p.y, selv: press }); if (press) { p.vx = i.x * 4.6; p.vy = 8.6; this.axis = Math.atan2(p.vy, p.vx); this.wobble(0.5); this.flungT = this.t; }
  }
  taggPos(k, t) { const g = this.tagger[k]; motionAt(g.motion, t, _m); return [g.x + _m.x, g.y + _m.y]; }
  // --- Stjernebilder ------------------------------------------------------------------
  // Rører du alle stjernene i et bilde, blir tegningen fast en stund
  tenn(i) {
    const ny = !(this.t - (this.tent[i] ?? -99) < 9); this.tent[i] = this.t; const b = this.bilder.find((q) => q.stjerner.includes(i)); if (ny) this.events.push({ k: 'stjerne', x: this.pegs[i].x, y: this.pegs[i].y, n: b ? b.stjerner.filter((q) => this.t - (this.tent[q] ?? -99) < b.tid).length : 1 });
    if (b && b.stjerner.every((q) => this.t - (this.tent[q] ?? -99) < b.tid)) { if (!(this.lit[b.id] > 0)) this.events.push({ k: 'bilde', id: b.id, x: this.p.x, y: this.p.y }); this.lit[b.id] = b.hold; }
  }
  beat() { this.takt = 1 - this.takt; this.events.push({ k: 'takt', n: this.takt }); }

  // Svev: et nytt trykk på W i lufta flater deg ut. Faller du for fort, blåser seilet igjen
  sail(h) {
    const p = this.p, up = this.input.y > 0; if (this.noSail) return;
    if (up && !this.yh && !p.sail && this.sailT > 0) { if (p.vy > -P.SRIV) { p.sail = 1; this.events.push({ k: 'seil', x: p.x, y: p.y }); } else this.events.push({ k: 'rives', x: p.x, y: p.y }); }
    if (!p.sail) return; let lift = false; for (const w of this.winds) if (w.opp && p.x > w.x0 && p.x < w.x1 && p.y > w.y0 && p.y < w.y1 && (w.knapp === undefined || this.lit[w.knapp] > 0)) lift = true;
    this.oppe = lift; if (!lift && p.vy < 0) this.sailT = Math.max(0, this.sailT - h); if (lift) this.sailT = P.SEIL; if (!up || !this.sailT) p.sail = 0;
  }

  // Lett modus: porten under deg lukker seg når du har fått feste over den
  ports() {
    for (const g of this.gates) {
      const y = this.p.y - g.top; if (y > 0.75 && this.half?.st === 'ute' && this.half.y < g.top) this.callHalf(true); // nytt område: du blir hel av deg selv
      if (!this.easy || y < -0.2) { g.off = true; continue; }
      if (g.off && this.grip && y > 0.4) { g.off = false; this.events.push({ k: 'port', id: g.gate, y: g.top }); }
    }
  }

  jump() {
    const v = this.power(), p = this.p, g = this.grip, c = this.charge, a = this.utvei(this.ang, v); if (g.kind === 'surf' && this.shapes[g.shape].motion) this.friT = this.t;
    if (g.kind === 'peg') { const st = this.pegState[g.peg], k = this.pegs[g.peg].kind; if (k === 'ledning' || k === 'ballong') { st.vx -= Math.cos(a) * v * 0.35; st.vy -= Math.sin(a) * v * 0.35; } }
    this.letGo('hopp'); this.beat();
    p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; this.axis = a; this.wobble(0.25 + 0.45 * c);
    this.events.push({ k: 'sprett', ext: 0.25 + 0.75 * c, x: p.x, y: p.y, a });
  }

  // Siktelinjen: samme fysikk, bare på liksom
  predict(sec) {
    const G = this.grip, V = this.sling ? this.slingV() : this.power(), a = G ? this.utvei(this.ang, V) : this.ang, e = { x: this.p.x, y: this.p.y, vx: Math.cos(a) * V, vy: Math.sin(a) * V }, out = [], fr = this.friT; if (G?.kind === 'surf' && this.shapes[G.shape].motion) this.friT = this.t;
    const lg = this.lastG, lt = this.lastT; if (G) this.lastG = G.kind === 'peg' ? -1 - G.peg : G.shape; else [e.x, e.y] = this.spoolPos(this.sling.id, this.t, [0, 0]); this.lastT = this.t;
    const n = Math.round(sec / P.H); let hit = null; const was = this.dev.map((s) => s.off); if (G) for (const s of this.dev) if (s.takt !== undefined) s.off = s.takt === this.takt; // hoppet skifter takten
    for (let i = 1; i <= n && !hit; i++) { hit = this.fly(e, this.t + i * P.H, P.H, 0, true); if (i % 11 === 0 || hit) out.push([e.x, e.y]); }
    this.lastG = lg; this.lastT = lt; this.friT = fr; this.dev.forEach((s, i) => { s.off = was[i]; });
    return { pts: out, hit };
  }

  // Først et lite kryp, så ruller den fortere og fortere så lenge du holder. Slipper du, triller den ut
  rulle(h) {
    const x = this.input.x, flatt = this.n[1] > 0.95 && !this.input.y && !this.shapes[this.grip.shape].planet;
    if (!flatt || (x && x !== this.rd)) { this.rt = Math.min(this.rt || 0, flatt ? 0.1 : 0.35); }
    if (x) this.rd = x; const ut = !x && (this.rt || 0) > 0.3 && flatt;
    this.rt = clamp((this.rt || 0) + (x && flatt ? h : -h * 6), 0, 0.25 + P.RULLT); const u = clamp((this.rt - 0.25) / P.RULLT, 0, 1), v = P.CRAWL + (P.RULL - P.CRAWL) * u * u * (3 - 2 * u); this.rull = u;
    if (!ut) return this.crawl(h, x, this.input.y, v);
    const s = this.grip, a = [this.p.x, this.p.y], m = this.crawl(h, this.rd, 0, v * u); if (this.n[1] < 0.95) { this.grip = s; [this.p.x, this.p.y] = a; this.anchor(); this.rt = 0; return 0; } return m; // triller aldri utfor av seg selv
  }

  // Bortover mot en lav kant går opp over den, og bort fra den går ned på golvet igjen. 1 opp, -1 ned, 0 for høyt
  trinn(x) {
    const p = this.p, n = this.n, mot = x * n[0] < 0; if (p.y > 189 || Math.abs(n[0]) < 0.7) return 0;
    for (let q = mot ? 0.1 : 0; q <= 1.25; q += 0.1) {
      let fri = true, golv = false; this.near({ x: p.x - (mot ? n[0] * 0.12 : 0), y: p.y + (mot ? q : -q) }, this.t, 0.03, (s, d, nx, ny) => { if (d < 0.02) fri = false; if (ny > 0.7 && (s.m.grip || s.topp)) golv = true; });
      if (mot && fri) return 1; if (!mot && golv) return -1;
    }
    return 0;
  }

  crawl(h, x = this.input.x, y = this.input.y, speed = P.CRAWL) {
    const p = this.p;
    if (!x && !y) return 0;
    // På en planet løper du rundt: retningen velges når du trykker, og holdes så lenge du holder
    const klode = this.shapes[this.grip.shape].planet && x; if (klode && Math.sign(x) !== Math.sign(this.sistX || 0)) this.rundt = this.n[1] < -0.35 ? -x : x; this.sistX = x;
    const tx = this.n[1], ty = -this.n[0]; let k = klode ? this.rundt : clamp(x * tx + y * ty, -1, 1);
    if (Math.abs(k) < 0.3) { const o = x && !y ? this.trinn(x) : 0; if (!o) return 0; k = o * ty; }
    const v = Math.sign(k) * speed * (this.n[1] < -0.5 ? 0.7 : 1) * (this.n[1] < 0.35 && y > 0 ? 0.7 : 1);
    const e = { x: p.x + tx * v * h, y: p.y + ty * v * h };
    let best = null, wall = false;
    this.near(e, this.t, 0.08, (s, d, nx, ny) => {
      if (!s.m.grip && !(s.topp && ny > 0.95)) { if (d < -0.002 && s.topp && s.id === this.grip.shape) return; if (d < -0.002 && s.mat !== 'gummi') wall = true; if (d < -0.002 && s.mat === 'gummi') wall = true; return; }
      // dytter vi inn i en ny flate, klatrer vi over på den
      const sc = d - (s.id === this.grip.shape ? 0.004 : 0);
      if (!best || sc < best.sc) best = { s, d, nx, ny, sc };
    });
    if (!wall && !best && this.input.x && Math.abs(p.x) < 12 && this.shapes[this.grip.shape].topp) { this.letGo('slapp'); p.vx = tx * v; return 0; } // ut over en glatt kant er det ingenting å holde i
    if (wall || !best) return 0;
    this.grip = this.hold(e, best.s, best.d, best.nx, best.ny); this.anchor();
    return v;
  }

  // --- Ett steg -------------------------------------------------------------------
  step() {
    const h = P.H, inp = this.input, p = this.p; if (this.slukt) return;
    this.t += h;
    if (this.pipe) return this.stepPipe(h);
    if (this.feather) return this.stepFeather(h);
    const press = inp.jump && !this.jh; if (press) { this.prevT = this.pressT; this.pressT = this.t; }
    if (this.grip || this.sling || (!this.sq && p.vy >= 0)) this.top = p.y; // høyeste punkt siden sist du hadde feste eller var på vei opp
    const release = !inp.jump && this.jh;
    this.jh = inp.jump;
    this.stepPegs(h);
    let moved = 0; if (!inp.x) this.sistX = 0;
    if (this.gates.length) this.ports();
    if (!this.grip) this.knust = null; if (inp.del && !this.dh && !this.sq && !this.sling && !this.knust) this.split(); this.dh = inp.del; if (this.half) this.stepHalf(h); this.devices(h);
    if (this.bo) this.stepBoble(h, press);
    else if (this.sq) this.stepSquish(h);
    else if (this.sling) this.stepSling(h);
    else if (this.grip) {
      this.anchor(); if (inp.jump || this.knust) this.rt = 0;
      const snelle = press && !this.fast ? this.bakkesnelle() : -1;
      if (snelle >= 0) { if (this.shapes[this.grip.shape].motion) this.friT = this.t; this.letGo('kast'); p.vx = 0; p.vy = 3; this.throwHalf(snelle); }
      else if (this.knust) this.stepKnust(h, press);
      else if (inp.jump) {
        if (!this.charging) { this.charging = true; this.charge = 0; this.ang = this.legal(this.startAngle()); }
        else {
          this.charge = Math.min((this.grip.kind === 'peg' && this.pegs[this.grip.peg].maks) || 1, this.charge + h / P.CHARGE);
          if (inp.x) this.ang -= inp.x * P.TURN * h * (Math.sin(this.ang) < -0.15 ? -1 : 1);
          if (inp.y > 0) this.ang = turnTo(this.ang, UP, P.TURN * h);
          if (inp.y < 0) this.ang = turnTo(this.ang, -UP, P.TURN * h);
          this.ang = this.legal(this.ang);
        }
      } else if (release && this.charging) { if (this.fast) this.holdt(); else this.jump(); }
      else {
        this.charging = false;
        if (this.grip.kind === 'surf' && this.golv > -0.5) moved = this.rulle(h);
        else if (inp.y < 0) { if (!this.fast) this.letGo('slapp'); else if (!(this.t - this.holdtT < 0.7)) this.holdt(); }
        else if (this.grip.kind === 'surf') moved = this.crawl(h);
      }
      // Kryper du ut over en portal, faller du inn i den
      if (this.grip && this.portals.length) { const q = { ...p, vx: 0, vy: 0 }; if (this.portals.some((o) => Math.abs(o.y - p.y) < 2 && Math.abs(o.x - p.x) < 2) && this.warp(q, this.t, true, true)) { this.letGo('portal'); this.warp(p, this.t, false, true); } }
      // Gelé siger: vegger og undersider holder deg bare en stund
      if (this.grip?.kind === 'surf' && this.golv < 0.35 && !this.paaMagnet() && this.shapes[this.grip.shape].mat !== 'reir') {
        const roof = this.golv < -0.5; this.tack = Math.max(0, this.tack - h / (roof ? P.ROOF : P.WALL));
        if (!this.tack) { if (roof) this.letGo('siger'); else { this.charging = false; if (!this.crawl(h, 0, -1, 2.4)) this.letGo('siger'); else moved = 0; } }
      } else if (this.grip) this.tack = Math.min(1, this.tack + h * 4);
      this.belte(h);
      // Dyttemagneten under ambolten
      for (const m of this.magnets) if (m.gun && this.grip && this.magnetState(m) && hyp(m.x - p.x, m.y - p.y) < 2.4 && p.y > m.y) { this.letGo('magnet'); p.vx = 0.9; p.vy = 14.6; this.wobble(0.7); this.events.push({ k: 'skutt', x: p.x, y: p.y }); }
    } else {
      this.air += h;
      let soon = false; // rett før landing: lad, eller redd deg, i stedet
      if (press) { const e = { ...p, gummi: false }; let hit = false, i = 0; while (!hit && i < 78) { i++; hit = !!this.fly(e, this.t + i * h, h, inp.x, true) || e.gummi; }
        // over en trampolin er vinduet lengre: et tidlig trykk skal aldri bruke luftspretten og drepe farten du kommer med
        soon = hit && (i < 26 || (e.gummi && p.vy < 0)); if (soon && i < 26) this.soonT = this.t; }
      const fresh = inp.jump && this.t - this.pressT < 0.3 && this.t - this.soonT > 0.3 && this.pressT - this.flungT > 0.14, near = fresh ? this.reach() : -1;
      if (near >= 0) this.throwHalf(near);
      else if (press && this.t - this.flungT > 0.14) { // litt for sent på trampolinen koster ingenting
        if (!soon && this.t - this.touchT < 0.12) {
          const a = Math.atan2(this.tn[1] + 1.1, this.tn[0] + inp.x * 0.5); p.vx = Math.cos(a) * 8.6; p.vy = Math.sin(a) * 8.6; this.axis = a; this.wobble(0.5); this.beat();
          this.events.push({ k: 'sprett', ext: 0.5, x: p.x, y: p.y, a });
        } else if (!soon && this.kicks > 0) {
          this.kicks--; this.beat();
          const y = inp.y || (inp.x ? 0.9 : 1), l = hyp(inp.x, y); p.vx = (inp.x / l) * P.KICK; p.vy = y > 0 ? Math.max(p.vy, (y / l) * P.KICK) : (y / l) * P.KICK; // bremser aldri et høyt sprett
          this.axis = Math.atan2(y, inp.x); this.wobble(0.6);
          this.events.push({ k: 'luft', ext: 0.7, x: p.x, y: p.y, a: this.axis });
        } else if (!soon) this.events.push(this.half ? { k: 'kanikke', x: p.x, y: p.y, spool: this.reach(true) } : { k: 'tomt', x: p.x, y: p.y });
      }
      this.sail(h);
      if (!this.sling) { const g = this.fly(p, this.t, h, inp.x, false); if (g) this.stick(g); else if (!this.sq && p.y > Y(168)) for (const [i, b] of this.bobler.entries()) if (!this.bobT[i] && hyp(b.x - p.x, b.y - p.y) < 0.85) { this.bo = { id: i, t: 0 }; p.sail = 0; p.vx *= 0.4; p.vy = clamp(p.vy, -2, 3); this.events.push({ k: 'boble', x: p.x, y: p.y }); break; } }
    }
    this.stans(); if (this.grip || this.sling || this.sq) p.sail = 0; this.yh = inp.y > 0;
    if (this.grip && !moved) this.still += h; else this.still = 0;
    this.moving = moved;
    this.shape(h);
    this.triggers(); const lk = this.level.lokk; if (lk && !this.pipe && hyp(p.x - lk.x, p.y - lk.y) < 0.95) { this.slukt = true; this.events.push({ k: 'slukt' }); return; }
    if (!this.pipe) this.secrets(h);
  }

  // Båndet tar deg med, også når du lader eller ligger flat. I enden faller du av
  belte(h) {
    const g = this.grip, s = g?.kind === 'surf' && this.shapes[g.shape]; if (!s?.belte) return;
    if (this.n[1] > 0.5) this.crawl(h, 1, 0, s.belte * (this.knust?.presset ? 4 : 1)); else if (this.n[0] > 0) { this.charging = false; this.letGo('belte'); this.p.vx = 1.6; }
  }
  // Stansene: er du under når den slår, blir du pannekake. Båndet går i fire ganger farten, og du kommer deg ikke opp før du har falt ut i enden
  stans() {
    const p = this.p; if (p.y < 33 || p.y > 36 || this.pipe || this.knust) return;
    for (const s of this.stansere) {
      const c = s.motion.c[0]; if (Math.abs(p.x - c) > 0.92) continue; this.place(s, this.t); const y = s.bb0 + s.pose.y; if (y > p.y + 0.18 || y < 33.3) continue;
      const b = this.shapes.find((q) => q.belte); this.charging = false; this.sling = this.sq = null; p.y = b.bb[3] + P.R; p.vx = p.vy = 0; this.stick(this.hold(p, b, 0, 0, 1)); this.knust = { t: 0, T: 9, fall: 0, k: 0, fart: 1, presset: true }; this.events.push({ k: 'stanset', x: p.x, y: p.y, nx: 0, ny: 1, f: 0, fall: 0 }); return;
    }
  }

  // Formen klumpen vil ha: midtpunkt, akse, strekk langs aksen og hvor dråpeformet den er
  shape(h = 0) {
    const p = this.p, v = this.vis; this.vk = h ? (this.vk ?? 1) + ((this.half ? 0.68 : 1) - (this.vk ?? 1)) * Math.min(1, h * 14) : this.half ? 0.68 : 1; const R = 0.45 * this.vk; // halve deg er mindre, og skal likevel stå på golvet
    let s, ang, off = 0, dx = 0, dy = 0, drop = 0, K = 330, C = 9;
    if (this.grip && this.grip.kind === 'peg') {
      ang = this.charging ? this.ang + Math.PI : -UP + this.input.x * 0.55 + Math.sin(this.t * 1.9) * 0.1;
      s = this.charging ? 1.25 + 0.8 * this.charge : 1.12; drop = 0.6; off = R * v.s - 0.1; dx = Math.cos(ang); dy = Math.sin(ang);
      if (this.charging) { K = 700; C = 40; }
    } else if (this.grip) {
      const [nx, ny] = this.n, m = this.moving || 0, w = Math.sin(this.t * 17);
      const rull = this.rt ? this.rull || 0 : 0; const lc = this.charge * 0.45 + (Math.floor(this.charge * 3 + 1e-6) / 3) * 0.55; s = this.charging ? 0.96 - 0.21 * lc : rull > 0.05 ? 0.84 + 0.16 * Math.min(1, rull * 2.5) : this.press && this.input.y < 0 ? Math.max(0.42, 0.8 - this.press * 0.6) : m ? 0.84 + 0.13 * w : 0.84 + 0.02 * Math.sin(this.t * 2.4);
      ang = Math.atan2(ny, nx) - Math.sign(m) * 0.22 * (1 - Math.min(1, rull * 2.5));
      if (this.charging) { K = 520; C = 13; ang = turnTo(ang, this.ang, 0.42); } // spenner seg i tre hakk, og hvert hakk fjærer
      if (this.knust) { // en dam, ett mislykket forsøk på å reise seg, og så opp
        const q = this.knust, igjen = q.T - q.t, u = q.T > 2.15 && q.fart === 1 ? clamp((q.t - 0.75) / 0.42, 0, 1) : 0; ang = v.ang = Math.atan2(ny, nx); s = igjen < 0.55 ? 1.12 : 0.2 + 0.012 * Math.sin(this.t * 9) + 0.34 * Math.sin(u * Math.PI) * (u < 1 ? 1 : 0); K = igjen < 0.55 ? 300 : 620; C = igjen < 0.55 ? 11 : 34; }
      off = R * v.s - P.R; dx = nx; dy = ny;
    } else if (this.sling) { // dråpeformet mot tråden når den holder igjen, spiss forover når den slipper
      const S = this.sling, hold = S.ph === 1; ang = this.ang + (S.ph ? Math.PI : 0); s = hold ? 1.02 + 0.2 * this.charge + clamp(-S.u * 0.02, -0.15, 0.2) : S.ph ? 1.5 : 1.18; drop = hold ? 0.18 + 0.3 * this.charge : S.ph ? 0.35 : 0; K = 600; C = hold ? 15 : 26; if (S.ph) v.ang = ang;
    } else if (this.sq) { // flat som en pannekake på det dypeste
      const q = this.sq; dx = q.nx; dy = q.ny; ang = v.ang = Math.atan2(dy, dx); s = 1.05 - (q.slam ? 0.63 : 0.42 + 0.24 * q.k) * (q.c ?? 0); v.s = s; v.vs = 0; off = R * s - P.R;
    } else if (this.bo) { ang = v.ang = UP; s = 0.96 + 0.06 * Math.sin(this.t * 5); drop = 0;
    } else if (p.sail) { // en liten dråpe som dingler under skjermen den laget av seg selv
      ang = v.ang = -UP + clamp(p.vx * 0.05, -0.35, 0.35); s = 1.1; drop = 0.45; K = 420; C = 16;
    } else {
      const sp = hyp(p.vx, p.vy); if (sp > 1.2) this.axis = Math.atan2(p.vy, p.vx);
      ang = this.axis; s = 1 + clamp((sp - 1.5) * 0.02, 0, 0.36); K = 420; C = 13; v.ang = ang;
    }
    if (!h) { v.s = s; v.vs = 0; v.ang = ang; v.drop = drop; }
    v.vs += ((s - v.s) * K - v.vs * C) * h; v.s = clamp(v.s + v.vs * h, this.knust ? 0.17 : 0.36, this.grip ? 2.4 : 1.8);
    v.ang = turnTo(v.ang, ang, 16 * h); v.drop += (drop - v.drop) * Math.min(1, h * 14);
    v.x = p.x + dx * off; v.y = p.y + dy * off;
    { const G = this.grip?.kind === 'surf' && this.charging, k = G ? (Math.cos(this.ang) * this.n[1] - Math.sin(this.ang) * this.n[0]) * this.charge : 0; this.bak = (this.bak || 0) + (k - (this.bak || 0)) * Math.min(1, h * 14); if (G) { v.x -= this.n[1] * this.bak * 0.16; v.y += this.n[0] * this.bak * 0.16; } else if (!this.grip) this.bak = 0; } // trekker seg tilbake fra siktet, som en strikk
  }

  // Dytter et mykt punkt ut av terrenget
  push(e, r = 0.012, cb) {
    this.near(e, this.t, r + 0.01 - P.R, (s, d, nx, ny) => {
      const k = d + P.R - r; if (k >= 0 || k < -0.34) return;
      if (cb) { cb(s, nx, ny, -k); return; }
      e.x -= nx * k; e.y -= ny * k; const vn = e.vx * nx + e.vy * ny; if (vn < 0) { e.vx -= nx * vn; e.vy -= ny * vn; }
    });
  }

  stepPegs(h) {
    for (let i = 0; i < this.pegs.length; i++) {
      const g = this.pegs[i], s = this.pegState[i];
      if (g.kind === 'spiker') continue;
      const mine = this.grip?.kind === 'peg' && this.grip.peg === i;
      if (g.kind === 'rusten') {
        if (s.gone > 0) { s.gone = Math.max(0, s.gone - h); continue; }
        if (mine) { s.timer += h; if (s.timer > g.life) { s.timer = 0; s.gone = 2.5; this.events.push({ k: 'knekk', x: g.x, y: g.y, peg: i }); this.letGo('knekk'); } } else s.timer = Math.max(0, s.timer - h * 0.7);
      } else if (g.kind === 'ledning') {
        if (!mine && !s.x && !s.y && !s.vx && !s.vy) continue;
        s.vx += (-70 * s.x - 2.6 * s.vx) * h; s.vy += (-60 * s.y - 2.6 * s.vy - (mine ? 14 : 0)) * h; s.x += s.vx * h; s.y += s.vy * h;
        if (!mine && Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) < 0.004) s.x = s.y = s.vx = s.vy = 0;
      } else if (g.kind === 'gaas') { // en gås bærer halve deg oppover, men hele deg er for tung
        const H = this.half, w = (mine ? (H ? 1 : 2) : 0) + (H?.st === 'ute' && H.g.kind === 'peg' && H.g.peg === i ? 1 : 0); if (!w && !s.y && !s.vy) continue;
        let mot = clamp(-s.y * 0.9, -2, 2); if (w === 1) mot = g.loft; if (w === 2) mot = -1.15; s.vy += (mot - s.vy) * 3 * h; s.y += s.vy * h;
        if (s.y > g.opp) { s.y = g.opp; s.vy = 0; } if (s.y < -2.6) { s.y = -2.6; s.vy = 0; } if (!w && Math.abs(s.y) + Math.abs(s.vy) < 0.02) s.y = s.vy = 0;
      } else if (g.kind === 'stjerne') {
        if (mine) { s.timer += h; if (s.timer > g.life) { s.timer = 0; this.letGo('brenner'); } } else s.timer = Math.max(0, s.timer - h * 2);
      } else if (g.kind === 'ballong') {
        if (s.gone > 0) { s.gone -= h; if (s.gone <= 0) s.x = s.y = s.vx = s.vy = s.timer = s.gone = 0; continue; }
        if (mine) {
          s.timer += h; s.vx += (-1.5 * s.vx - 0.6 * s.x) * h; s.vy += (g.lift - s.vy) * 2.2 * h; s.x += s.vx * h; s.y += s.vy * h;
          if (s.timer > g.life) { this.events.push({ k: 'smell', x: g.x + s.x, y: g.y + s.y, peg: i }); s.gone = 2.5; s.timer = 0; this.letGo('smell'); }
        } else if (s.x || s.y) {
          s.timer = Math.max(0, s.timer - h); s.vx += (-1.2 * s.x - 2 * s.vx) * h; s.vy += (-1.2 * s.y - 2 * s.vy) * h; s.x += s.vx * h; s.y += s.vy * h;
          if (Math.abs(s.x) + Math.abs(s.y) < 0.02) s.x = s.y = s.vx = s.vy = s.timer = 0;
        }
      }
    }
  }

  magnetState(m, at = this.t) {
    // 1 = trekker, -1 = dytter, 0 = av
    if (m.knapp !== undefined && (this.lit[m.knapp] > 0) !== m.naar) return 0;
    if (m.kran) { motionAt(m.motion, at, _m); if (_m.x > m.motion.dx * 0.94) return 0; } // endebryteren: kranen slipper lasten ytterst til høyre
    if (!m.cycle) return 1;
    let t = (at + (m.phase || 0)) % m.cycle.reduce((q, c) => q + c[1], 0);
    for (const [s, d] of m.cycle) { if (t < d) return s; t -= d; }
    return 0;
  }

  windState(w, at = this.t) {
    if (!w.period) return 1;
    const s = Math.sin(((at + (w.phase || 0)) / w.period) * Math.PI * 2);
    return clamp(0.5 + s * 1.6, w.min ?? 0, 1);
  }

  triggers() {
    const L = this.level, p = this.p;
    for (const d of L.dun || []) if (!this.got.has(d.id) && hyp(d.x - p.x, d.y - p.y) < 0.85) { this.got.add(d.id); this.kicks = this.maxKicks; this.events.push({ k: 'dun', x: d.x, y: d.y, id: d.id }); }
    // Der en fjær har hengt, er det fortsatt litt løft igjen: et nytt hopp i lufta, om du har brukt det
    if (!this.grip && !this.half && !this.sling && !this.bo && this.kicks < this.maxKicks) for (const d of L.dun || []) if (this.got.has(d.id) && hyp(d.x - p.x, d.y - p.y) < 0.85 && !(this.t - this.glimt[d.id] < 2.5)) { this.glimt[d.id] = this.t; this.kicks = this.maxKicks; this.events.push({ k: 'glimt', x: d.x, y: d.y }); }
    for (const q of (this.easy ? [] : L.pipes)) {
      const [x0, y0, x1, y1] = q.mouth;
      if (p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1) { this.pipe = { id: q.id, s: 0, v: 4 }; this.grip = null; this.charging = false; this.charge = 0; this.events.push({ k: 'ror', id: q.id, x: p.x, y: p.y }); return; }
    }
    const e = L.end;
    if (e && !this.done && this.grip && this.n[1] > 0.5 && hyp(e.x - p.x, e.y - p.y) < e.r) { this.done = true; this.events.push({ k: 'reir', x: e.x, y: e.y }); }
  }

  // Rør og hemmelige veier: du følger en strek og skytes ut i enden
  stepPipe(h) {
    const L = this.level, st = this.pipe, p = [...L.pipes, ...(L.secrets || [])].find((q) => q.id === st.id), n = p.pts.length;
    st.v = p.v || Math.min(30, st.v + 14 * h); st.s += st.v * h;
    let r = st.s;
    for (let i = 1; i < n; i++) {
      const A = p.pts[i - 1], B = p.pts[i], l = hyp(B[0] - A[0], B[1] - A[1]);
      if (r <= l) { const dx = (B[0] - A[0]) / l, dy = (B[1] - A[1]) / l; Object.assign(this.p, { x: A[0] + dx * r, y: A[1] + dy * r, vx: dx * st.v, vy: dy * st.v }); this.shape(h); return; }
      r -= l;
    }
    const z = p.pts[n - 1], y = p.pts[n - 2], l = hyp(z[0] - y[0], z[1] - y[1]), o = p.out || [((z[0] - y[0]) / l) * 9, ((z[1] - y[1]) / l) * 9 + 5];
    Object.assign(this.p, { x: z[0], y: z[1], vx: o[0], vy: o[1], sail: 0 }); this.axis = Math.atan2(o[1], o[0]); this.kicks = this.maxKicks; this.air = 0; this.lastS = this.t; this.wobble(0.6);
    this.pipe = null; this.top = z[1]; this.pads = {}; this.used = {}; this.padTop = -99; this.events.push({ k: 'ut', x: z[0], y: z[1], a: this.axis, id: p.id, secret: !!p.v });
  }

  // Skjulte snarveier: noen tar deg når du rører dem, andre må du klemme deg ned i
  // En snarvei er en vei tilbake: den er stengt til du har vært så høyt som den fører
  stengt(q) { return q.til !== undefined && this.rekord < q.til; }
  secrets(h) {
    const p = this.p; let on = null;
    if (this.grip && this.still > 0.2 && p.y > this.rekord) { const r = this.rekord; this.rekord = p.y; for (const q of [...this.level.secrets, ...this.level.launchers]) if (r < q.til && p.y >= q.til) this.events.push({ k: 'aapnet', id: q.id }); }
    for (const q of this.level.secrets || []) {
      const [x0, y0, x1, y1] = q.mouth;
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1 || this.t - this.lastS < 1) continue;
      on = q.id;
      const i = this.input, ok = { ned: this.grip && i.y < 0 && !this.charging, venstre: i.x < 0, stille: this.grip && !i.x && !i.y && !i.jump }[q.need];
      this.press = ok ? this.press + h : 0; if (this.press < q.hold) break;
      this.press = 0; if (this.stengt(q)) { this.lastS = this.t; this.events.push({ k: 'stengt', id: q.id, til: q.til, x: p.x, y: p.y }); break; } this.pipe = { id: q.id, s: 0, v: q.v }; this.grip = null; this.charging = false; this.charge = 0; this.moving = 0; this.found.add(q.id);
      this.events.push({ k: 'hemmelig', id: q.id, x: p.x, y: p.y }); return;
    }
    if (!on) this.press = 0; this.onSecret = on;
    for (const q of this.level.launchers || []) {
      const [x0, y0, x1, y1] = q.box;
      if (q.knapp !== undefined && !(this.lit[q.knapp] > 0)) continue;
      if (!this.grip || (this.t + (q.fase || 0)) % q.period > 0.15 || this.n[1] < 0.5 || p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      if (this.stengt(q)) { if (this.t - this.lastS > 2) { this.lastS = this.t; this.events.push({ k: 'stengt', id: q.id, til: q.til, x: p.x, y: p.y }); } continue; }
      this.letGo('skutt'); p.vx = q.vx; p.vy = q.vy; this.axis = UP; this.wobble(0.8); if (q.lyn) { this.events.push({ k: 'lynet', x: p.x, y: p.y }, { k: 'skutt', x: p.x, y: p.y }); continue; } this.found.add(q.id); this.events.push({ k: 'hemmelig', id: q.id, x: p.x, y: p.y }, { k: 'skutt', x: p.x, y: p.y });
    }
  }

  // Etter reiret: fuglen bærer deg. Hvor godt, kommer an på hvor mange fjær den fikk tilbake (antall, 1–25).
  stepFeather(h) {
    const p = this.p, inp = this.input, fl = this.featherT = (this.featherT || 0) + h, ground = this.level.ground + 0.42, k = clamp((this.antall - 1) / 24, 0, 1), near = clamp((p.y - ground) / 5, 0, 1);
    const styrt = [2.7, 1.5, 0.7, 0, 0][this.grad], E = this.level.end; let vx, vy, r = 1.8;
    if (this.grad === 4 && fl < 5.2) { // alle fjærene: først en hel runde rundt månen
      const a = -0.35 + (fl / 5.2) * 6.9, R = 6.2 * Math.min(1, fl / 0.9), x = E.x + Math.sin(a) * R, y = E.y + 0.6 - Math.cos(a) * R * 0.8 + 1.4; vx = (x - p.x) * 5; vy = (y - p.y) * 5; r = 9;
    } else if (fl < styrt) { vx = 0.6; vy = p.vy - 15 * h; p.vy = Math.max(-26, vy); r = 0; // for få: den faller før den flyr
    } else {
      const u = fl - styrt, hakk = (1 - k) ** 1.6, flaks = Math.sin(u * (2.1 + 1.2 * k)); this.napp = hakk * Math.max(0, Math.sin(u * 1.7)) ** 6; // med få fjær mister den taket i lufta igjen og igjen
      vx = Math.sin(u * 1.15) * (1.6 + 2.6 * k) + Math.sin(u * 5.3) * 2.2 * hakk + inp.x * (1.6 + 2.2 * k) - p.x * 0.12; vy = (-5.4 + 1.1 * k) * (1 + 0.8 * clamp((p.y - ground - 8) / 30, 0, 1)) + flaks * (0.6 + 1.5 * k) - 9 * this.napp + inp.y * 1.2; r = fl < styrt + 1 ? 3.2 : 1.8;
      vy = vy * (0.3 + 0.7 * near) - (1 - near) * (0.3 + 3.4 * hakk); vx *= near;
    }
    p.vx += (vx - p.vx) * h * r; if (r) p.vy += (vy - p.vy) * h * r;
    p.x = clamp(p.x + p.vx * h, -11, 11); p.y = Math.max(ground, p.y + p.vy * h);
    if (p.y <= ground + 0.001 && !this.landed) { this.landed = true; this.events.push({ k: 'landet', x: p.x, y: p.y, v: -p.vy }); }
    const v = this.vis; v.x = p.x; v.y = p.y; v.ang = -Math.cos(fl * 1.15) * 0.55 * near; v.s = 1.22 + 0.08 * Math.sin(fl * 2.3); v.drop = 0; this.air += h;
  }
}
