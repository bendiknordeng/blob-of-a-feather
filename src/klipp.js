// Filmklippene underveis: første gang du når et område, og første gang en knapp gjør noe et annet sted. Blandes inn i Game.
import { mat, hex } from './geo.js';
import { ZONES, TOPP } from './level.js';
import { BILDE } from './snor.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), glatt = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); }, L = (a, b, k) => a + (b - a) * k, $ = (id) => document.getElementById(id);
// Hvert område: det kameraet dveler ved, fra og til [x, y, avstand]
const STED = {
  verk: [[1.6, 35.2, 15], [-0.6, 35.0, 12.5]], klokke: [[3.4, 46.8, 15], [1.0, 48.4, 12]], tak: [[-6.6, 77.6, 15], [-8.4, 78.6, 11]], ledning: [[7.4, 95.4, 16], [4.6, 98.6, 14]], himmel: [[2.4, 109.6, 18], [0.2, 112, 16]],
  torden: [[5.6, 135.6, 17], [3.6, 138, 14.5]], trekk: [[-2, 154.4, 21], [2, 156.6, 17]], boble: [[1.0, 173.4, 16], [2.2, 176.4, 13.5]], nordlys: [[0, 196.5, 30], [0, 201, 25]], stjerner: [[-5.4, 214.8, 17], [3.6, 222.6, 18]], bane: [[3.6, 237.4, 22], [-1.4, 243.6, 24]],
};
const A = 0.3, B = 3.5, C = 6.9; // stedet, og så turen fra toppen av området ned til deg

export const klipp = {
  // --- Felles -------------------------------------------------------------------------------------
  startKlipp(k) { this.klipp = { t: 0, ...k }; this.mode = 'klipp'; this.playing = false; this.calm(); document.body.dataset.mode = 'klipp'; document.body.classList.toggle('blikk', k.kind === 'knapp'); this.lift = null; this.laer = null; this.visLaer(); },
  sluttKlipp() {
    const k = this.klipp, s = this.sim; if (!k) return; this.klipp = null; this.slor(0); $('kort').className = '';
    if (k.snap && (!s.grip || Math.hypot(s.cx - k.x, s.cy - k.y) > 0.02)) { s.load(k.snap); for (const g of s.dev) g.k = g.off ? 0 : 1; }
    s.events.length = 0; this.acc = 0; this.mode = 'spill'; this.playing = true; this.calm(); document.body.dataset.mode = 'spill'; const c = this.cam; c.bx = c.x; c.by = c.y; c.roll = 0;
    if (k.kind === 'omraade') { this.visSnor(7); c.bx = s.cx * 0.82; c.by = s.cy + 1.6; c.dist = this.fri(20); if (s.cy > 60 && s.grip) this.mutter = { t: 0, x: s.cx + (s.cx > 0 ? -0.7 : 0.7), y: s.cy - 0.1, d: s.cx > 0 ? -1 : 1, T: Math.sqrt((2 * s.cy) / 9.82) }; }
    this.save();
  },
  fri(d) { const asp = this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight); return d * clamp(1.25 / asp, 1, 1.75); },
  klippStep(dt) {
    const k = this.klipp, t0 = k.t; k.t += dt; const at = (q) => t0 < q && k.t >= q;
    if (k.kind === 'omraade') {
      const z = ZONES[k.i]; if (at(A)) { this.snd.omraade(k.i); this.kort(k.i); } if (at(A + 0.5)) this.nar.zone(z.id);
      if (k.t >= C) this.sluttKlipp(); return;
    }
    const reise = clamp((k.t - 0.12) / k.T, 0, 1), b = k.b; if (b) b.f = k.ferd = reise * reise * (3 - 2 * reise); else k.ferd = glatt(reise);
    if (at(0.12)) this.snd.puls(k.T); if (reise >= 1 && k.hold !== undefined) { k.hold = undefined; this.snd.framme(); this.shake = Math.max(this.shake, 0.25); const [x, y] = k.P.at(-1); this.ring({ x, y: y - 0.2, nx: 0, ny: 1 }, 1.8, true); this.burst(26, x, y, { v: 4, life: 0.8, c: hex(k.farge).map((v) => v * 2.4), s: 0.045, t: 5 }); if (k.dev) this.snd.luke(); }
    if (k.t >= 0.12 + k.T + 0.55 + 0.3) this.sluttKlipp();
  },
  klippCam(dt) {
    const k = this.klipp, t = k.t, c = this.cam, s = this.sim, asp = this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight), W = clamp(1.5 / asp, 1, 1.9), hx = s.cx * 0.82, hy = s.cy + 1.6, hd = this.fri(20); let sl = 0;
    if (k.kind === 'omraade') {
      if (t < A) { c.x = L(k.cx, hx, t / A); c.y = L(k.cy, hy, t / A); c.dist = k.cd; }
      else if (t < B) { const [p, q] = STED[ZONES[k.i].id], u = 1 - (1 - (t - A) / (B - A)) ** 1.8; c.x = L(p[0], q[0], u); c.y = L(p[1], q[1], u); c.dist = L(p[2], q[2], u) * W; }
      else { const u = glatt((t - B) / (C - B - 0.15)), topp = (ZONES[k.i + 1]?.y ?? TOPP) - 4; c.x = L(0, hx, u); c.y = L(topp, hy, u); c.dist = L(27 * W, hd, u); }
      for (const q of [A, B]) sl = Math.max(sl, 1 - Math.abs(t - q) / 0.18);
    } else {
      const [x, y] = this.langs(k.P, k.ferd || 0), inn = glatt(t / 0.3), ut = glatt((t - 0.12 - k.T - 0.55) / 0.3), D = k.D * W; c.x = L(L(k.cx, x, inn), hx, ut); c.y = L(L(k.cy, y + 0.3, inn), hy, ut); c.dist = L(L(k.cd, D, inn), hd, ut);
    }
    this.shake *= Math.exp(-dt * 7); const m = this.opt.shake ? this.shake : 0; c.x += Math.sin(this.time * 61) * m * 0.3; c.y += Math.sin(this.time * 73) * m * 0.3;
    c.ox = 0.25 * Math.sin(this.time * 0.3) - c.x * 0.05; c.oy = 0.8; c.roll = 0; this.flash *= Math.exp(-dt * 3); this.slor(clamp(sl * 1.25, 0, 1));
  },
  // Punktet en andel u langs en knekt linje
  langs(P, u) { let l = 0; const S = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), T = S.reduce((a, b) => a + b, 0) || 1; for (let i = 0; i < S.length; i++) { if (l + S[i] >= u * T - 1e-6) { const k = S[i] ? (u * T - l) / S[i] : 0; return [L(P[i][0], P[i + 1][0], k), L(P[i][1], P[i + 1][1], k)]; } l += S[i]; } return P.at(-1); },

  // --- Et nytt område -----------------------------------------------------------------------------
  startOmraade(i) { const s = this.sim, trygt = s.grip?.kind === 'surf' && s.golv > 0.5 && !this.level.shapes[s.grip.shape].belte; this.startKlipp({ kind: 'omraade', i, frys: !trygt, snap: s.save(), x: s.cx, y: s.cy, cx: this.cam.x, cy: this.cam.y, cd: this.cam.dist }); },
  // Navnet på området, bokstav for bokstav, hengt på snoren
  kort(i) {
    const z = ZONES[i], e = $('kort'); e.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${BILDE[z.id]}</svg><b>${[...z.name].map((c, n) => `<i style="--n:${n}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</b><svg class="strek" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 6Q100 18 200 10T400 8"/></svg>`;
    e.className = ''; void e.offsetWidth; e.className = 'vis';
  },

  // --- Det en knapp gjør --------------------------------------------------------------------------
  // Følger strømmen langs kabelen. Verden står stille så lenge, så det koster deg ingenting
  startKnapp(e) {
    const s = this.sim, id = e.id, key = `k${id}${e.on ? '' : '-av'}`; if (this.mode !== 'spill' || !s.grip || this.nar.seen.has(key) || ['g', 'h'].includes(id) || (!e.on && id !== 'c')) return;
    const b = s.buttons.find((q) => q.id === id), bi = this.level.bilder.find((q) => q.id === id), dev = s.dev.find((q) => q.knapp === id); let P = b ? b.kabel.map((p) => [...p]) : [[...bi.linjer[2]]];
    if (id === 'c') { const m = s.magnets.find((q) => q.kran), o = s.magPos(m); P = e.on ? P.slice(0, 3) : [...P, [o.x, o.y]]; }
    const maal = dev && [(dev.bb[0] + dev.bb[2]) / 2, (dev.bb[1] + dev.bb[3]) / 2], lyn = this.level.launchers.find((q) => q.knapp === id), kl = s.planeter.find((q) => q.trekk === id);
    if (!b || (id === 'k' && kl)) P.push(kl ? [kl.x, kl.y] : maal || [lyn.x, lyn.y]); if (b && lyn) P.push([lyn.x, lyn.y + 0.3]);
    let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    this.nar.seen.add(key); const c = this.cam, asp = this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight), H = c.dist * 0.268 - 1.2, [mx, my] = P.at(-1); if (b) b.f = 0;
    if (Math.abs(my - c.y) < H && Math.abs(mx - c.x) < H * asp) { this.ring({ x: mx, y: my - 0.2, nx: 0, ny: 1 }, 1.4, true); this.burst(18, mx, my, { v: 3.5, life: 0.7, c: hex(b ? b.farge : 0xffd98a).map((v) => v * 2.4), s: 0.045, t: 5 }); this.snd.framme(); return; } // du ser det allerede, så ingen film
    this.startKlipp({ kind: 'knapp', frys: true, b, dev, P, T: clamp(l / 40, 0.3, 0.5), D: dev && dev.bb[3] - dev.bb[1] > 6 ? 15 : 12.5, hold: id, farge: b ? b.farge : 0xffd98a, cx: c.x, cy: c.y, cd: c.dist });
  },
  // Gnisten som løper langs kabelen
  tegnKlipp(it, t) {
    const k = this.klipp; if (k?.kind !== 'knapp' || !k.ferd || k.hold === undefined) return; const c = hex(k.farge); for (let i = 0; i < 9; i++) { const [x, y] = this.langs(k.P, Math.max(0, k.ferd - i * 0.012)); it('prikk', mat(x, y, (k.b?.z ?? -0.4) + 0.16, 0, (i ? 0.15 : 0.24 + 0.04 * Math.sin(t * 40)) * (1 - i / 10)), [...c.map((v) => Math.min(1, v + 0.35)), 1], [3 - i * 0.25, 0, 0, 1]); }
  },
};
