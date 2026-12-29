// Høyden: alt som tegnes over skyene, og alt som får deg til å kjenne hvor langt ned det er. Blandes inn i Game.
import { Y } from './hoyde.js';
import { mat } from './geo.js';
import { ZONES } from './level.js';
import { mul, rx } from './fugl.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), $ = (id) => document.getElementById(id), glatt = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const hak = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
// Hva du er høyere enn nå
const HOYERE = [[6, 'a giraffe'], [10, 'a diving tower'], [31, 'a blue whale, standing up'], [57, 'the Leaning Tower of Pisa'], [93, 'the Statue of Liberty'], [139, 'the Great Pyramid'], [169, 'the Washington Monument'], [228, 'the Golden Gate Bridge'], [330, 'the Eiffel Tower'], [443, 'the Empire State Building'], [455, 'any blob before you']];


export const oppe = {
  // --- Høyden ----------------------------------------------------------------------------------------------
  // En løs mutter ruller utfor. Så lenge tar det før den treffer bakken
  mutterStep(dt) {
    const m = this.mutter; if (!m) return; const t0 = m.t; m.t += dt; const at = (q) => t0 < q && m.t >= q; if (at(0.1)) this.snd.mutter(1);
    if (m.y > Y(232)) { if (at(2.6)) { this.toast('It is not coming down'); this.mutter = null; } return; }
    if (at(0.6 + m.T)) { this.snd.mutter(clamp(1 - m.y / 330, 0.2, 1)); this.toast(`${m.T.toFixed(1)} seconds to the ground`); this.mutter = null; }
  },
  // Er du delt i to, følger bildet deg som vanlig, bare litt lenger unna. Er den andre halvdelen utenfor, ligger den i en boble i skjermkanten og peker dit den er
  utsyn(tx, ty, td, dt) { this.toK = (this.toK || 0) + ((this.sim.half ? 1 : 0) - (this.toK || 0)) * (1 - Math.exp(-dt * 2.5)); return [tx, ty, td * (1 + 0.1 * this.toK)]; },
  halvboble() {
    const h = this.sim.half, e = $('halvt'); let on = false;
    if (h?.st === 'ute' && this.mode === 'spill') { const [x, y] = this.r.project(h.x, h.y), W = innerWidth, H = innerHeight, m = 52, X = x * W, Y = y * H; on = X < 8 || X > W - 8 || Y < 8 || Y > H - 8; if (on) { const px = clamp(X, m, W - m), py = clamp(Y, m + 90, H - m); e.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`; e.style.setProperty('--a', `${Math.atan2(Y - py, X - px).toFixed(3)}rad`); } }
    if (this.halvPaa !== on) { this.halvPaa = on; e.classList.toggle('vis', on); }
  },
  // --- Skimmeren ---------------------------------------------------------------------------------------------
  // Venter en madrass (rosa) eller en portal (lilla) under bildet, skinner den svakt opp fra bunnkanten, akkurat der den ligger bortover. Ikke mer: resten finner du ut selv
  finnPute() {
    const s = this.sim, hx = s.cx, hy = s.cy, P = (this.puter ||= s.shapes.filter((q) => q.mat === 'gummi' && !q.motion && q.bb[2] - q.bb[0] > 1));
    const fri = (x, a, b) => { for (let y = a; y < b; y += 0.4) if (s.inside(x, y, 0.15)) return false; return true; }, bort = (x) => { const d = Math.sign(x - hx) || 1; for (let q = hx; (x - q) * d > 0; q += 0.2 * d) if (s.inside(q, hy + 0.3, 0.12)) return false; return true; };
    const O = s.portals.filter((o) => Math.sin(s.portalAngle(o)) > 0.7).map((o) => ({ bb: [o.x - o.w, 0, o.x + o.w, o.y], portal: true }));
    let ut = null, best = 14; for (const q of [...P, ...O]) { const [a, , b, top] = q.bb, dy = hy - top; if (q.off || dy < 4 || dy > (q.portal ? 22 : 18)) continue; const x = [0.5, 0.35, 0.65, 0.2, 0.8].map((u) => a + (b - a) * u).find((x) => Math.abs(x - hx) < Math.min(best, q.portal ? 14 : 9) && fri(x, top + 0.5, hy + 0.3) && bort(x)); if (x !== undefined) { best = Math.abs(x - hx); ut = q; } }
    return ut;
  },
  skimmer(dt) {
    const s = this.sim, e = $('skimmer'); this.skT = (this.skT || 0) - dt; if (this.skT <= 0 && s.grip) { this.skT = 0.25; this.pute = this.finnPute(); }
    const q = this.pute; let on = false; if (q && this.mode === 'spill') { const [a, , b, top] = q.bb, [x0] = this.r.project(a, top), [x1, y] = this.r.project(b, top); on = y > 1.01; if (on) { const w = (x1 - x0) * innerWidth; e.style.width = `${w.toFixed(1)}px`; e.classList.toggle('portal', !!q.portal); e.style.transform = `translateX(${(x0 * innerWidth).toFixed(1)}px)`; } }
    if (this.skPaa !== on) { this.skPaa = on; e.classList.toggle('vis', on); }
  },

  // Høyden i et språk alle forstår
  sammenlign() { const h = this.stats.best, i = HOYERE.findLastIndex((q) => h > q[0]); if (i < 0) return; if (this.enn !== i) { const ny = this.enn !== undefined || i === 0; this.enn = i; $('enn').textContent = `higher than ${HOYERE[i][1]}`; if (ny) { $('enn').classList.remove('ny'); void $('enn').offsetWidth; $('enn').classList.add('ny'); } } },
  // Fallet: meterne du mister, mens du mister dem
  fallmeter() {
    const s = this.sim, e = $('fall'), f = s.top - s.cy, on = this.mode === 'spill' && !s.grip && !s.feather && !s.pipe && s.p.vy < -11 && f > 8; if (on) { this.falt = f; e.textContent = `−${Math.round(f)} m`; e.style.fontSize = `${Math.min(150, 40 + f * 2)}px`; }
    if (on !== !!this.faller) { this.faller = on; e.classList.toggle('vis', on); }
  },
  // Skyggen av deg selv over jorda: svai i høyden, og blikket trekkes nedover
  get hoyt() { return clamp((this.sim.cy - Y(60)) / Y(190), 0, 1); },

  // --- Oppladningen ------------------------------------------------------------------------------------------
  // Siktet er bare starten av hoppet: dråper som renner ut dit du skal, fortere og varmere jo mer du har ladet
  sikte(it, t) {
    const s = this.sim, C = s.charge, P = s.predict(0.32).pts, n = P.length; if (n < 2) return; this.renn = (this.renn || 0) + (0.05 + 0.1 * C);
    for (let i = 0; i < n - 1; i++) { const f = i + (this.renn % 1), a = Math.min(n - 2, Math.floor(f)), k = f - a, x = P[a][0] + (P[a + 1][0] - P[a][0]) * k, y = P[a][1] + (P[a + 1][1] - P[a][1]) * k, u = f / (n - 1), v = Math.atan2(P[a + 1][1] - P[a][1], P[a + 1][0] - P[a][0]), r = 0.056 * Math.min(1, u * 5) * (1 - u) ** 0.6 * (0.8 + 0.35 * C); it('halv', mat(x, y, 0.35, v, r * (1.5 + 1.3 * C), r * (1.05 - 0.2 * C), r), [0.5 + 0.45 * C, 0.85 - 0.25 * C, 0.12, 1], [0.12 + 0.16 * C * (1 - u), 0, 0, 1]); }
  },
  // Hvert hakk: et klikk, et rykk i kroppen og to små dråper. På det siste glimter det
  lading(it, t, dt) {
    const s = this.sim, K = this.klump, S = s.sling, C = s.charging && (s.grip || S) ? s.charge : 0, n = [0.33, 0.66, 1].filter((q) => C >= q).length;
    if (n > (this.lad || 0)) {
      this.snd.trinn(n - 1); s.vis.vs -= 1.5 + 0.7 * n; K.v2 -= 1.6 + 0.5 * n; K.p2 = s.ang; this.rumle(0.12 * n, 40);
      if (S) { const q = s.spoolPos(S.id, s.t, [0, 0]); if (K.arm) K.arm.jig = 0.5 + 0.2 * n; this.rygg = (this.rygg || 0) + 0.7; for (let i = 0; i < 4 + 2 * n; i++) this.burst(1, q[0], q[1], { a: Math.random() * 6.283, sp: 0.3, v: 2.5 + n, life: 0.3, c: [3, 1.6, 0.5], s: 0.03, t: 6 }); }
      if (dt > 0 && s.grip?.kind === 'surf') for (const q of [-1, 1]) K.drip(s.cx + s.n[1] * 0.3 * q, s.cy - s.n[0] * 0.3 * q - 0.1, s.n[1] * q * (0.9 + 0.5 * n), 1.0 + 0.5 * n, 0.018 + 0.006 * n); if (n === 3) this.glimt = { t: 0 };
    }
    this.lad = n; this.spent = (this.spent || 0) + (C - (this.spent || 0)) * Math.min(1, dt * (C ? 7 : 16));
    const G = this.glimt; if (G) { G.t += dt; const u = G.t / 0.42; if (u >= 1) this.glimt = null; else { const r = Math.sin(u * Math.PI) * 0.62; for (const q of [0, 1]) it('prikk', mat(K.mid[0] - 0.36, K.mid[1] + 0.36, K.z + 0.5, u * 0.7 - 0.35 + (q * Math.PI) / 2, 0.34 * r, 0.024 * r, 0.024 * r), [1, 0.97, 0.8, 1], [2.2, 0, 0, 1]); } }
  },
  // Slippet: kroppen strekker seg ut av grepet, dråpene står etter, og kameraet kaster seg med
  slapp(e) {
    const k = clamp((e.ext - 0.25) / 0.75, 0, 1), K = this.klump, s = this.sim, c = Math.cos(e.a), d = Math.sin(e.a); s.vis.s = Math.min(s.vis.s, 0.8); s.vis.vs += 5 + 13 * k; K.v3 += 4 * k; K.p3 = e.a; if (k > 0.95) this.slow = Math.max(this.slow, 0.035);
    for (let i = 0; i < 2 + 7 * k; i++) { const v = 1.2 + 3.4 * Math.random() * k, w = (Math.random() - 0.5) * 2.4; K.drip(e.x - c * 0.2, e.y - d * 0.2, -d * w + c * v * 0.6, c * w + d * v * 0.6, 0.018 + 0.03 * Math.random()); }
  },

  // --- Hendelser der oppe ------------------------------------------------------------------------------------
  oppeEvent(e) {
    const s = this.sim, K = this.klump;
    if (e.k === 'lynet') { this.flash = 0.35; this.shake = 0.7; this.rumle(0.9, 260); K.joy = 1.4; K.trail = 1.6; K.flap = 1; K.flip(s.p.vx < 0 ? -1 : 1, 2, 0.8); K.strom = 1.2; this.ring({ x: e.x, y: e.y, nx: 0, ny: 1 }, 3, true); this.burst(46, e.x, e.y, { v: 9, life: 0.6, c: [1.6, 2.4, 4], s: 0.035, t: 3 }); this.lift = { y: e.y, top: e.y }; this.nar.once('lynet', 'You were struck by lightning. Upwards. The insurance does not cover that.'); return true; }
    if (e.k === 'boble') { this.snd.boble(); K.joy = 0.6; this.nar.once('boble', 'A bubble. ← → to steer, ↓ to slow down, space to get out.'); return true; }
    if (e.k === 'blopp') { this.snd.blopp(e.selv); this.burst(22, e.x, e.y, { v: 3.4, life: 0.5, c: [0.9, 1.3, 1.6], s: 0.03, t: 5 }); this.ring({ x: e.x, y: e.y, nx: 0, ny: 1 }, 1); K.flap = 1; if (!e.selv) K.hit(5, 0, 1); return true; }
    if (e.k === 'stjerne') { this.snd.stjerne(e.n); this.burst(14, e.x, e.y, { v: 2.6, life: 0.8, c: [2.4, 1.9, 0.8], s: 0.035, t: 5 }); return true; }
    if (e.k === 'bilde') { this.snd.bilde(); this.flash = 0.14; const b = this.level.bilder.find((q) => q.id === e.id); this.toast(b.navn); for (const [x, y] of b.linjer) this.burst(9, x, y, { v: 2.4, life: 1.1, c: [2.4, 1.9, 0.8], s: 0.04, t: 5 }); return true; }
    if (e.k === 'slukket') { this.snd.slukket(); return true; }
    return false;
  },

  drawOppe(it, near, t, dt) {
    const s = this.sim, L = this.level, y0 = this.cam.y, q = [0, 0], q2 = [0, 0], lys = (x, y, z, r, c, g = 1, a = 1) => it('prikk', mat(x, y, z, 0, r, r, r), [...c, 1], [g, 0, 0, a]), sjanse = (r) => dt > 0 && Math.random() < dt * r;
    if (this.mutter && this.mutter.t < 2.4) { const m = this.mutter, u = Math.max(0, m.t - 0.35), op = m.y > Y(232); it('mutter', mat(m.x + m.d * (0.5 * Math.min(m.t, 0.35) + u * 0.9), op ? m.y + 0.2 + u * 0.7 : m.y - 0.05 - 4.9 * u * u, 0.25, t * 7), [1.3, 1.25, 1.1, 1], [0.1, 0, 0, 1]); }
    if (y0 < 104) return;
    const rorer = dt > 0;
    // Gjessene
    s.pegs.forEach((p, i) => {
      if (p.kind === 'gaas' && near(p.y, 18)) {
        s.pegPos(i, s.t, q); s.pegPos(i, s.t + 0.05, q2); const st = s.pegState[i], v = (q2[0] - q[0]) * 20; p.dir = p.dir ?? 1; if (Math.abs(v) > 0.25) p.dir += (Math.sign(v) - p.dir) * Math.min(1, dt * 7); const d = Math.abs(p.dir) < 0.15 ? 0.15 : p.dir;
        const tung = s.grip?.peg === i && !s.half, f = t * (tung ? 17 : 8) + i * 2, y = q[1] - 0.12 + 0.05 * Math.sin(f), M = mat(q[0] - 0.05, y, -0.05, clamp(st.vy * 0.06, -0.15, 0.2) * d, d, 1, 1); it('gaas', M);
        for (const sd of [1, -1]) it('gaasving', mul(mul(M, mat(0, -0.28, sd > 0 ? 0.12 : -0.34, 0, 1, 1, sd)), rx(-(0.15 + 0.75 * Math.sin(f)))));
        if (tung && sjanse(9)) this.burst(1, q[0] + d * 1.2, y + 0.6, { a: 1.57, sp: 2, v: 2.4, life: 0.5, c: [0.6, 0.9, 1.2], s: 0.03, t: 3 });
      } else if (p.kind === 'stjerne' && near(p.y, 14)) {
        const a = s.t - (s.tent[i] ?? -99), b = L.bilder.find((o) => o.stjerner.includes(i)), on = a < b.tid || s.lit[b.id] > 0, slutt = on && !s.lit[b.id] && b.tid - a < 3 ? 0.6 + 0.4 * Math.sin(t * 18) : 1, z = (on ? 1.1 : 0.85) * (1 + 0.06 * Math.sin(t * 3 + i)) * (a < 0.3 ? 1.5 - a * 1.6 : 1); it('stjerne', mat(p.x, p.y, -0.1, 0.12 * Math.sin(t * 0.9 + i), z, z, z), on ? [1, 0.82, 0.36, 1] : [0.42, 0.5, 0.86, 1], [on ? 1.1 * slutt : -0.15, 0, 0, 1]); if (on && sjanse(5)) this.burst(1, p.x, p.y, { v: 1, life: 0.8, c: [2, 1.6, 0.6], s: 0.02, t: 5 });
      }
    });
    // Stjernebildene: streken tegnes mens du finner dem, og blir tykk når bildet er ferdig
    for (const b of L.bilder) if (near(b.linjer[0][1], 18)) {
      const n = b.stjerner.filter((i) => s.t - (s.tent[i] ?? -99) < b.tid).length, igjen = s.lit[b.id] || 0; b.f = (b.f || 0) + ((igjen > 0 ? 1 : (n / b.stjerner.length) * 0.5) - (b.f || 0)) * Math.min(1, dt * 6); const blink = igjen > 0 && igjen < 3 ? 0.55 + 0.45 * Math.sin(t * 16) : 1; let lengde = 0; const deler = b.linjer.slice(1).map((p, i) => { const l = Math.hypot(p[0] - b.linjer[i][0], p[1] - b.linjer[i][1]); lengde += l; return l; }); let gaatt = 0;
      deler.forEach((l, i) => { const A = b.linjer[i], B = b.linjer[i + 1]; for (let d = 0; d < l; d += 0.3) { const k = d / l, on = (gaatt + d) / lengde < b.f, r = on ? 0.05 * (igjen > 0 ? 1.4 : 1) * blink : 0.022; lys(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, -0.35, r, on ? [1, 0.82, 0.4] : [0.4, 0.46, 0.8], on ? 0.9 : -0.2); } gaatt += l; });
    }
    // Boblene
    const sape = (x, y, r, k = 1) => { const w = 0.05 * Math.sin(t * 3.1 + x); it('boble', mat(x, y, 0.05, 0, r * (1 + w), r * (1 - w), r), [0.7 + 0.3 * Math.sin(t + x), 0.85, 1, 1], [0.12, 0, 0, 0.2 * k]); it('bobleglans', mat(x, y, 0.05, 0.1 * Math.sin(t), r, r, r), [1, 0.95, 1, 1], [0.4, 0, 0, 0.8 * k]); };
    L.bobler.forEach((b, i) => { if (!near(b.y)) return; const g = s.bobT[i], k = g > 0 ? clamp(1 - g / 1.2, 0, 1) : 1; if (s.bo?.id !== i && k > 0.02) sape(b.x, b.y - 0.7 * (1 - k) + 0.06 * Math.sin(t * 1.7 + i), 0.7 * k); });
    if (s.bo) { const [x, y] = this.klump.mid, k = 1 - s.bo.t / 6.5; sape(x, y, (s.half ? 0.5 : 0.76) * (1 + (k < 0.25 ? 0.05 * Math.sin(t * 40) : 0)), k < 0.25 ? 0.5 + 0.5 * Math.sin(t * 30) : 1); }
    L.tagger.forEach((g, i) => { if (near(g.y, 14)) { const p = s.taggPos(i, s.t), a = 0.08 * Math.sin(t * 1.3 + i), H = g.heng, bx = p[0] - Math.sin(a) * 0.62, by = p[1] + Math.cos(a) * 0.62, tx = H.x ?? p[0], l = Math.hypot(tx - bx, H.y - by); it('kaktus', mat(p[0], p[1], 0, a));
      it(H.skinne ? 'snorbak' : 'snorbit', mat(bx, by, H.skinne ? 0 : -0.1, Math.atan2(bx - tx, H.y - by), 1, l, 1)); if (H.skinne || H.trinse) it('trinse', mat(tx, H.y, H.skinne ? -0.95 : -0.1, p[H.skinne ? 0 : 1] * -9)); } });
    for (const p of s.planeter) if (near(p.y, 18)) {
      s.place(p, s.t); const av = p.trekk !== undefined && !(s.lit[p.trekk] > 0); p.vk = (p.vk ?? 1) + ((av ? 0 : 1) - (p.vk ?? 1)) * Math.min(1, dt * 5); const m = 0.4 + 0.6 * p.vk; it('klode' + p.id, mat(p.cx, p.cy, 0, 0.05 * Math.sin(t * 0.5 + p.id)), [m, m, m * (1.25 - 0.25 * p.vk), 1]);
      if (p.vk > 0.1) for (let k = 0; k < 2; k++) { const u = (t * 0.35 + k / 2) % 1, r = (p.r + p.rekk * (1 - u)) * 2; it('halo', mat(p.cx, p.cy, -0.5, 0, r, r, 0.4), [0.5, 0.6, 1, 1], [-0.3, 0, 0, 0.16 * Math.sin(u * Math.PI) * p.vk]); }
      else if (Math.sin(t * 2) > 0.6) it('sover', mat(p.cx, p.cy + 0.1, 1.0, 0, 3), [1, 1, 1, 1]);
    }
    for (const g of L.ting) { if (g.kind === 'maane' || !near(g.y)) continue; if (g.kind === 'hull') { for (const [k, c] of [[1, [0.55, 0.25, 1]], [0.6, [1, 0.5, 0.9]]]) it('virvel', mat(g.x, g.y, -0.6 + k * 0.2, t * (4 - k * 2), k * 0.95, k * 0.95, 1), [...c, 1], [0.7, 0, 0, 1]); it('prikk', mat(g.x, g.y, -0.1, 0, 0.2, 0.2, 0.1), [0, 0, 0, 1], [-1, 0, 0, 1]); } else it(g.kind, mat(g.x, g.y, 0)); }
    // Lynet: platen lades, og så slår det ned
    for (const g of L.launchers) if (g.lyn && !g.sleiv && near(g.y, 15)) {
      const paa = g.knapp === undefined || s.lit[g.knapp] > 0, gt = s.t + (g.fase || 0), ph = gt % g.period, n = Math.floor(gt / g.period), lad = paa ? clamp((ph - g.period + 1.3) / 1.3, 0, 1) : 0, X = g.x + 0.9, Y = g.y + 2.1; if (n !== g.n0) { if (g.n0 !== undefined && paa && rorer) { g.slag = 0.3; g.fro = n * 7.3 + g.x; const d = Math.abs(g.y - s.cy); this.snd.torden(clamp(1 - d / 26, 0.25, 1)); this.flash = Math.max(this.flash, 0.1); this.shake = Math.max(this.shake, 0.12); this.burst(16, X, Y, { v: 6, life: 0.4, c: [1.6, 2.4, 4], s: 0.025, t: 3 }); } g.n0 = n; }
      if (lad > 0) { lys(X, Y, -0.95, 0.12 + 0.16 * lad + 0.05 * Math.sin(t * 50), [0.6, 0.8, 1], 1 + 4 * lad); for (let i = 0; i < 5; i++) if (hak(i + Math.floor(t * 20)) < lad) lys(g.x - 0.8 + 1.6 * hak(i * 3 + Math.floor(t * 20)), g.y + 0.05 + 0.25 * hak(i * 5 + Math.floor(t * 20)), 0.1, 0.03, [0.7, 0.85, 1], 3); }
      g.slag = Math.max(0, (g.slag || 0) - dt); if (g.slag > 0 && Math.sin(g.slag * 70) > -0.4) { let x = X, y = Y; for (let i = 0; i < 16; i++) { const nx = X + (hak(g.fro + i * 1.7) - 0.5) * (1.1 + i * 0.16), ny = y + 1.0, a = Math.atan2(ny - y, nx - x), l = Math.hypot(nx - x, ny - y); it('prikk', mat((x + nx) / 2, (y + ny) / 2, -0.9, a, l * 0.56, 0.05 + 0.06 * g.slag, 0.05), [0.75, 0.88, 1, 1], [7, 0, 0, 1]); x = nx; y = ny; } }
    }
    // Skydekkene du stiger gjennom, og de som reiser forbi langt der nede
    for (const [h, n, z0, c] of [[Y(126), 14, -7, [0.62, 0.62, 0.78]], [Y(148), 16, -7, [0.98, 0.9, 0.86]], [Y(150), 8, -22, [1, 0.94, 0.9]], [Y(168), 5, -26, [0.95, 0.97, 1]]]) if (near(h, 22)) for (let i = 0; i < n; i++) { const w = 60 + -z0 * 1.4, x = ((((i * 9.7 + t * (0.25 + (i % 3) * 0.12)) % w) + w) % w) - w / 2; it('skydott', mat(x, h - 1.6 + (i % 4) * 0.75, z0 - (i % 5) * 1.8, 0, 1.5 + (i % 3) * 0.7), [...c, 1], [0.04, 0, 0, 1]); }
    if (near(Y(141), 20)) { const x = ((t * 5) % 130) - 65; it('fly', mat(x, Y(139.5), -30, 0.03, 1.6)); for (let i = 1; i < 26; i++) lys(x - 3.6 - i * 1.3, Y(139.5), -30, 0.12 + i * 0.012, [0.95, 0.95, 1], 0.1, 0.5 * (1 - i / 26)); }
    if (near(Y(222), 22)) { const x = ((t * 0.9 + 14) % 70) - 35; it('satellitt', mat(x, Y(224) + x * 0.06, -13, 0.5 + t * 0.06, 1.2)); }
    if (near(Y(243), 20)) { const X = 9.6 + 0.3 * Math.sin(t * 0.4), M = mat(X, Y(243) + 0.4 * Math.sin(t * 0.55), -4.2, 0.25 + 0.12 * Math.sin(t * 0.3), 1.25); it('romfarer', M); it('romarm', mul(mul(M, mat(0.28, 0.2, 0)), mat(0, 0, 0, 0.35 * Math.sin(t * 4)))); if (this.playing && Math.abs(s.cy - Y(243)) < 5 && s.still > 0.5) this.nar.once('romfarer', 'Someone is waving. Wave back. You have no arms, but it is the thought.'); }
    if (y0 > Y(206)) { const T = t * 0.23, n = Math.floor(T), u = (T - n) * 5; if (u < 1) { const x = (hak(n) - 0.2) * 40, y = y0 + 4 + hak(n + 3) * 9; for (let i = 0; i < 14; i++) lys(x - u * 26 + i * 0.5, y - u * 9 + i * 0.17, -24, 0.09 * (1 - i / 14), [1, 0.95, 0.8], 2 * (1 - u)); } }
    // Nordlyset: piler i lufta viser hele tiden hvilken vei alt faller. Rosa er opp, grønt er ned
    for (const q of this.level.snu) if (y0 > q.y0 - 12 && y0 < q.y1 + 12) { const o = s.oppned ? 1 : -1, c = o > 0 ? [1, 0.42, 0.85] : [0.35, 0.95, 0.65], k = 1 + 2 * Math.max(0, 1 - (t - (this.snudT ?? -9)) / 0.8); this.pilA = (this.pilA || 0) + o * k * 0.03; for (let i = 0; i < 26; i++) { const x = -11 + ((i * 7.31) % 22), h = 24, v = (((hak(i) * h + this.pilA) % h) + h) % h, y = y0 - h / 2 + v; if (y > q.y0 && y < q.y1) it('merke', mat(x, y, -1.6, (o * Math.PI) / 2, 0.55 + 0.35 * hak(i + 9)), [...c, 1], [0.7 * k, 0, 0, Math.min(0.75, 0.34 * k)]); } }
    this.neste = ZONES[this.zoneI + 1];
  },
};
