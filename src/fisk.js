// Fristelsen: en gyllen fjær i en snor, helt øverst, der alt annet også henger i snor. Snoren tilhører noen. Blandes inn i Game.
import { mat } from './geo.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), $ = (id) => document.getElementById(id), S = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const hak = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
const SNAPP = 3.35, UT = 8.3; // når kjeften lukker seg, og når du spyttes ut igjen
const GULL = [1.7, 1.2, 0.35, 1];

export const fisk = {
  // Du tok den. Straffen lagres med en gang, så det hjelper ikke å lukke siden
  startGap() {
    const s = this.sim, L = this.level.lokk, m = this.stats.easy ? L.lett : L.hard, fall = s.cy - m.y0, n = (this.stats.slukt = (this.stats.slukt || 0) + 1);
    this.stats.falls++; this.stats.fallen += fall; this.stats.worst = Math.max(this.stats.worst, fall); const s0 = s.save(); s.reset(m.x, m.y0 + 0.5); this.restY = m.y0; this.save(); s.load(s0); s.slukt = true;
    this.gap = { t: 0, n, m, fra: s.cy }; this.mode = 'slukt'; this.playing = false; this.calm(); document.body.dataset.mode = 'slukt'; this.nar.quiet(); this.snd.hush = 11; Object.assign(s.p, { vx: 0, vy: 0, sail: 0 }); s.events.length = 0; this.klump.joy = 1.2; this.snd.dun(); this.snd.finale(); this.utsikt = this.mutter = null;
    this.burst(30, L.x, L.y, { v: 2.6, life: 1.4, c: [2.6, 1.8, 0.6], s: 0.035, t: 5 });
  },
  skipGap() { const g = this.gap; if (g && g.t < UT - 0.05 && g.t > (g.n > 1 ? 0.5 : SNAPP + 0.4)) g.t = UT - 0.05; },
  gapStep(dt) {
    const g = this.gap, t0 = g.t, s = this.sim, L = this.level.lokk; g.t += dt; const t = g.t, at = (q) => t0 < q && t >= q, K = this.klump, svelg = $('svelg');
    if (t < UT) { for (let i = 0; i < 4; i++) s.shape(dt / 4); const e = Math.min(1, dt * 14); s.p.x += (L.x - s.p.x) * e; s.p.y += (L.y - 0.62 + 0.5 * S(t, 1.15, 1.3) - s.p.y) * e; s.vis.ang = Math.PI / 2; }
    const linjer = g.n === 1 ? [[1.75, 'That was not one of its feathers.', 1.5], [4.9, 'Everything up here hangs on a string. That one was attached to someone.', 3.2]] : g.n === 2 ? [[1.75, 'Again.', 1.4], [4.9, 'It remembers you. It has missed you, in its way.', 3]] : [[1.75, 'You know each other by now.', 1.4], [4.9, `Trip number ${g.n}. Mind your step.`, 3]]; linjer.forEach(([q, l, d]) => { if (at(q)) this.nar.tell(l, d); });
    if (at(0.75) || at(0.92)) this.snd.slukk(0.4); if (at(1.1)) { this.snd.slukk(1); K.joy = 0; } if (at(1.18)) { this.snd.rykk(); K.hit(8, 0, -1); this.shake = 0.15; }
    if (at(1.7)) this.snd.oye(0); if (at(2.15)) this.snd.oye(1); if (at(2.7)) { this.snd.brol(); K.nei(); } if (t > 2.7 && t < SNAPP) this.shake = Math.max(this.shake, 0.5);
    if (t < SNAPP) K.glance = t < 1.1 ? [0, 1, 1] : t < 1.7 ? [0, 1, 1] : [Math.sin(t * 5), 0.4, 1];
    if (at(SNAPP - 0.12)) { svelg.classList.add('igjen'); } if (at(SNAPP)) { this.snd.smekk(); this.shake = 1; this.rumle(1, 300); }
    // I magen: først ett par øyne, så noen til
    if (at(4.1)) svelg.classList.add('a'); if (at(5.1)) { svelg.classList.add('b'); this.snd.bit(3); } if (at(5.8)) { svelg.classList.add('c'); this.snd.bit(-6); } if (at(6.9)) svelg.classList.add('opp'); for (const q of [3.9, 4.8, 5.6, 6.3, 7.1]) if (at(q)) this.snd.mage();
    svelg.style.setProperty('--x', t < 4.7 ? '0' : t < 5.3 ? '-1' : t < 6.2 ? (t < 5.75 ? '-1' : '1') : '0'); if (t > 3.9 && t < UT) { const k = S(t, 4.0, UT - 0.3), h = Math.round(g.fra + (g.m.y0 - g.fra) * k); if (h !== g.h) { g.h = h; $('dybde').textContent = `${h} m`; if (h % 9 === 0) this.snd.tikk(0.3); } }
    if (t0 < UT && t >= UT) { // ut igjen, der alt begynte
      const m = g.m; s.reset(m.x, m.y); s.slukt = false; s.kicks = 0; s.p.vy = -9; s.top = m.y; K.reset(); K.joy = 0; this.zoneI = m.zone; this.restY = m.y0; this.topGrip = m.y0; this.cam.bx = m.x * 0.82; this.cam.by = m.y - 2.6; this.mode = 'spill'; this.playing = true; this.calm(); this.acc = 0; document.body.dataset.mode = 'spill'; this.nar.quiet(); this.snd.spytt(); this.shake = 0.5; this.hud(true);
      svelg.className = 'ut'; for (let i = 0; i < 26; i++) { const a = -1.57 + (Math.random() - 0.5) * 1.3, v = 4 + Math.random() * 9; K.drip(m.x + (Math.random() - 0.5), m.y + 0.6, Math.cos(a) * v, Math.sin(a) * v, 0.03 + Math.random() * 0.06); }
    }
    if (at(UT + 0.6)) svelg.className = ''; if (at(UT + 3.6)) this.nar.say(['', 'It was a very nice feather, though.', 'Second time. The first one is on the fish.'][g.n] || 'It would like you to know that it is not personal.', 2); if (t > UT + 4) this.gap = null;
  },
  gapCam() {
    const t = this.gap.t, L = this.level.lokk, c = this.cam, asp = this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight), W = clamp(1.5 / asp, 1, 1.9), k = S(t, 0, 0.6), u = S(t, 1.35, 2.6), v = S(t, 2.75, 3.3); this.gap.c0 ||= [c.x, c.y, c.dist]; const [x0, y0, d0] = this.gap.c0;
    c.x = c.bx = x0 + (L.x - x0) * k; c.y = c.by = y0 + (L.y + 0.1 + 0.9 * u - 0.5 * v - y0) * k; c.dist = d0 + ((6.2 + 15 * u - 9 * v) * W - d0) * k; c.ox = c.oy = 0; const m = this.opt.shake ? this.shake : 0; c.x += Math.sin(this.time * 91) * m * 0.16; c.y += Math.sin(this.time * 77) * m * 0.16; c.roll = 0.05 * u * Math.sin(t * 1.3); this.shake *= 0.92; this.flash *= 0.94;
  },

  // Fisken: lx, ly er der lokket henger, D hvor langt bak den er, aapen 0–1, blikk 0–1 for hvert øye, l hvor mye du ser av den
  tegnFisk(it, { lx, ly, D, aapen = 0, oye = [0, 0], l = 1, tent = 1, gjesp = 0 }, t) {
    const x = lx, y = ly + 0.5 + 0.05 * Math.sin(t * 0.9), z = -D, T = (c, k = 1) => [c[0] * l * k, c[1] * l * k, c[2] * l * k, 1], w = 2.75 + 0.35 * aapen, ho = 0.32 + 1.25 * aapen + gjesp, hu = 0.42 + 2.0 * aapen + gjesp, my = y - 0.75 + 0.25 * aapen;
    it('lokkesnor', mat(lx, ly, 0, 0, 1, 1, D), T([1, 1, 1], tent > 0.5 ? 1.6 : 1), [tent * 0.25, 0, 0, 1]);
    it('dun', mat(lx + 0.02, ly - 0.25, 0.05, 1.35 + 0.16 * Math.sin(t * 1.7), 0.8), [GULL[0] * (0.12 + tent), GULL[1] * (0.12 + tent), GULL[2] * (0.12 + tent), 1], [0.9 * tent, 0, 0, 1]); if (tent > 0.05) for (const q of [0, 1]) { const u = (t * 0.5 + q / 2) % 1; it('halo', mat(lx, ly, -0.2, 0, 1.1 + u * 1.5, 1.1 + u * 1.5, 0.5), [1, 0.8, 0.3, 1], [0.6, 0, 0, 0.35 * Math.sin(u * Math.PI) * tent]); }
    it('angler', mat(x, y, z), T([1, 1, 1])); const kjeve = 0.35 * aapen;
    it('prikk', mat(x, my + (ho - hu) / 2, z + 0.12, 0, w * 0.98, (ho + hu) / 2, 0.42), [0, 0, 0, 1], [-1, 0, 0, 1]); if (aapen > 0.05) it('halv', mat(x, my - hu * 0.62, z + 0.5, 0, 1.5, 0.45 * aapen, 0.35), T([0.75, 0.16, 0.22]));
    it('lepp', mat(x, my, z + 0.42, 0, w, ho, 1), T([1, 1, 1])); it('lepp', mat(x, my, z + 0.42 + kjeve, 0, w, -hu, 1), T([1, 1, 1]));
    for (let i = 0; i < 12; i++) { const a = Math.PI * (0.09 + (0.82 * (i + 0.5)) / 12), b = Math.PI * (0.09 + (0.82 * i) / 11), L1 = 0.38 + 0.5 * hak(i + 2), L2 = 0.55 + 0.75 * hak(i + 31); it('tann', mat(x + Math.cos(a) * w * 0.94, my + Math.sin(a) * ho * 0.96, z + 0.5, 0.12 * Math.cos(a), 0.9, L1 * (0.75 + 0.5 * aapen), 0.9), T([1, 1, 1])); it('tann', mat(x + Math.cos(b) * w * 0.94, my - Math.sin(b) * hu * 0.96, z + 0.56 + kjeve, -0.12 * Math.cos(b), 1, -L2 * (0.75 + 0.5 * aapen), 1), T([1, 1, 1])); }
    for (const sd of [0, 1]) { const o = oye[sd], ex = x + (sd ? 1.75 : -1.75), ey = y + 1.75, r = sd ? 0.78 : 0.7; if (o < 0.04) { it('sover', mat(ex, ey, z + 0.95, 0, 9, -7, 4), T([1, 1, 1])); continue; } it('prikk', mat(ex, ey, z + 0.45, 0, r, r * o, 0.6), [1, 0.92, 0.55, 1], [0.35 + 0.5 * o, 0, 0, 1]); const p = 0.24 - 0.1 * aapen, dx = clamp((lx - ex) * 0.13, -0.26, 0.26); it('prikk', mat(ex + dx, ey - 0.24 * o, z + 1.02, 0, p, Math.min(p, r * o * 0.8), 0.1), [0, 0, 0, 1], [-1, 0, 0, 1]); }
  },
  drawFisk(it, near, t) {
    const L = this.level.lokk, g = this.gap, s = this.sim; if (!L) return;
    if (g && g.t > UT - 0.1) { // den slipper deg ut over skraphaugen, blunker, og svømmer hjem
      const u = Math.max(0, g.t - UT), opp = 1.2 * u + 3.4 * Math.max(0, u - 1.1) ** 2; if (u < 3.4) this.tegnFisk(it, { lx: g.m.x, ly: g.m.y + 1.5 + opp, D: 3.2 + u, aapen: 1 - S(u, 0.35, 0.8), oye: [u > 1.0 && u < 1.5 ? 0 : 1, 1], l: 0.9, tent: S(u, 0.6, 0.9) }, t); return;
    }
    if (g) { const q = g.t, v = S(q, 2.7, SNAPP - 0.05), tent = q < 0.75 ? 1 : q < 1.1 ? (Math.sin(q * 60) > 0 ? 1 : 0.1) : 0; this.tegnFisk(it, { lx: L.x, ly: L.y + 0.5 * S(q, 1.15, 1.3), D: 11 - 9.6 * v, aapen: S(q, 2.75, 3.05) * (1 - S(q, SNAPP - 0.14, SNAPP)), oye: [S(q, 1.7, 1.95), S(q, 2.15, 2.35)], l: 0.07 + 0.35 * S(q, 1.6, 2.4) + 0.6 * v, tent }, t); return; }
    if (s.feather || !near(L.y, 16)) return; const d = Math.hypot(L.x - s.cx, L.y - s.cy);
    if (this.cut) return; // åpningsfilmen røper ingenting
    this.tegnFisk(it, { lx: L.x, ly: L.y + 0.08 * Math.sin(t * 1.1), D: 11, l: 0.055, tent: 0.85 + 0.15 * Math.sin(t * 2.3) }, t); if (this.playing && Math.random() < 0.1) this.burst(1, L.x + (Math.random() - 0.5) * 0.8, L.y + (Math.random() - 0.5) * 0.8, { v: 0.3, life: 1.6, c: [2.4, 1.7, 0.5], s: 0.022, t: 5 });
    if (this.playing && d < 7 && s.still > 0.3) { if (this.stats.slukt) this.nar.once('lokk' + this.stats.slukt, 'You know what that is. You know exactly what that is.', 2); else this.nar.once('lokk', 'A golden feather. The bird never mentioned a golden feather.', 2); }
  },
};
