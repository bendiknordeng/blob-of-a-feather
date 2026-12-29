// Det regisserte: åpningsfilmen, demonstrasjonen av delingen og slutten i reiret. Blandes inn i Game.
import { Y } from './hoyde.js';
import { mat } from './geo.js';
import { tegnFugl, tegnLos, ryker } from './fugl.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), L3 = (a, b, k) => a + (b - a) * k;
const hak = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
// Fugler ser seg rundt i små rykk
export const blikk = (t, s) => { const q = t * 0.9 + s * 3.7, i = Math.floor(q), u = Math.min(1, (q - i) * 8), e = u * u * (3 - 2 * u), a = (n) => [(hak(n + s * 17) - 0.35) * 0.55, (hak(n * 1.7 + s * 5) - 0.5) * 1.7], A = a(i - 1), B = a(i); return [L3(A[0], B[0], e), L3(A[1], B[1], e)]; };
// Når hver svale letter, hvor den sitter på reirkanten, plassen i formasjonen, og når ungen mister fjær
const TAKEOFF = [2.1, 2.5, 2.3, 2.85, 3.05], SETE = [5.75, 4.05, 5.2, 3.55, 4.6], SLOT = [[0, 0, 0], [-1.0, 0.28, -0.9], [-1.1, -0.3, 0.7], [-2.0, 0.55, -1.7], [-2.2, -0.55, 1.3]], TAP = [6.5, 7.15, 7.7, 8.15, 8.5, 8.8, 9.05, 9.3];
const KLIPP = [5.4, 10.8, 15.9, 18.1, 20.3, 22.5]; // klippene i filmen

export const film = {
  intro() { this.cut = { t: 0 }; this.mode = 'intro'; this.playing = false; this.calm(); this.klump.bare = true; this.klump.asleep = true; document.body.dataset.mode = 'intro'; },
  skipIntro() { if (this.mode !== 'intro') return; this.cut = null; this.slor(0); this.mode = 'spill'; this.playing = true; this.calm(); this.klump.bare = this.klump.asleep = false; document.body.dataset.mode = 'spill'; const s = this.sim; this.cam.bx = s.cx; this.cam.by = s.cy + 2; this.nar.quiet(); this.kort(0); this.snd.omraade(0); setTimeout(() => { if (!this.klipp) document.getElementById('kort').className = ''; }, 4600); setTimeout(() => { if (this.mode === 'spill') this.nar.start(); }, 4700); this.save(); },
  introStep(dt) {
    const c = this.cut, t0 = c.t; c.t += dt; const t = c.t, at = (q) => t0 < q && t >= q, K = this.klump, s = this.sim; for (let i = 0; i < 4; i++) s.shape(dt / 4);
    [[0.7, 'In autumn they fly south. All of them at once.', 3.4], [5.8, 'The smallest one was losing its feathers. One by one.', 3.8], [11.3, 'Without them, it only got as far as home.', 2.8], [16.0, 'One of the feathers fell further than the rest.', 3.4], [22.8, 'At the very bottom, a blob was asleep. It had never owned anything.', 3.3], [28.7, 'It looked at the feather. It looked up.', 2.5], [31.7, 'So that is what it was. A bird.', 2.8]].forEach(([q, l, d]) => { if (at(q)) this.nar.tell(l, d); });
    for (let i = 0; i < 5; i++) if (at(TAKEOFF[i])) { this.snd.bird(); this.snd.hiss(700, 0.18, 0.12, { q: 0.7 }); } for (const [n, q] of TAP.entries()) if (at(q)) { this.snd.hiss(950, 0.22, 0.2, { q: 0.8 }); this.snd.blopp(false); const h = this.heltPos(q); for (let i = 0; i < 14; i++) this.burst(1, h.x - 0.1, h.y, { v: 1.6, life: 1.6, c: i % 2 ? [0.55, 0.8, 1.2] : [1.3, 1.25, 1.15], s: 0.022, t: 5 }); } for (const q of KLIPP.slice(2, 5)) if (at(q + 0.2)) this.snd.hiss(420, 1.6, 0.07, { q: 0.5 }); if (at(4.4) || at(7.7) || at(13.2)) this.snd.bird();
    if (t > 22) K.glance = t < 26.9 ? [-1, 0.2, 1] : t < 27.4 ? [1, 0.2, 1] : t < 28.7 ? [0, 1, 1] : t < 30 ? [0.5, 0.1, 1] : [0.25, 1, 1]; if (t > 22.3 && t < 26) { const a = 1.9 * K.t, f = Math.sin(a); s.vis.vs += Math.cos(a) * 9 * dt; if (f > 0 && !(this.pust > 0)) this.snd.snork(true); if (f < 0 && this.pust > 0) this.snd.snork(false); this.pust = f; }
    if (at(26.32)) { K.asleep = false; K.nei(); K.wide = 1.5; this.snd.nei(1.5); s.vis.vs += 9; this.burst(9, s.cx + 0.2, s.cy + 0.1, { v: 1.8, life: 0.4, c: [0.9, 1.2, 1.5], s: 0.02, t: 5 }); this.snd.blopp(true); } if (at(27.5)) K.joy = 1.2; if (at(26.1)) { K.bare = false; K.hit(5, 0, 1); this.snd.dun(); this.burst(18, s.cx, s.cy + 0.5, { v: 1.8, life: 2, c: [1.5, 1.35, 1.1], s: 0.02, t: 5 }); s.vis.vs -= 5; }
    if (at(32.2) || at(33.0)) { K.flap = 1; s.vis.vs -= 8; this.snd.boing(0.5); } if (t > 34.5) this.skipIntro();
  },
  // Fjæra som faller. Den vugger som et løv: høyest og mest på skrå ytterst i svingen, flat og raskest i midten.
  // Fallet er klippet i rolige biter, i stedet for å rase forbi hele tårnet. Gir [x, y, vinkel, vri]
  fallen(t) {
    const E = this.level.end, s = this.sim, lov = (u, x, y, v, A, w, f = 0) => { const p = u * w + f; return [x + A * Math.sin(p), y - v * u + 0.3 * A * Math.sin(p) ** 2, 0.62 * Math.sin(p), 0.45 * Math.sin(p * 0.5)]; };
    if (t < KLIPP[2]) { const u = t - 13.7, k = clamp(u / 0.7, 0, 1), e = k * k * (3 - 2 * k), q = lov(u, E.x + 0.95 + 0.25 * u, E.y - 0.2, 0.5, 0.42 * e, 2.1, -1.2); return [E.x + 0.45 + (q[0] - E.x - 0.45) * e, E.y - 0.38 + (q[1] - E.y + 0.38) * e, q[2] * e + 0.3 * (1 - e), q[3] * e]; }
    if (t < KLIPP[3]) return lov(t - KLIPP[2], 0.2, Y(238.3), 1.35, 0.85, 2.0, 0.4);
    if (t < KLIPP[4]) return lov(t - KLIPP[3], 0.6, Y(163.2), 1.35, 0.8, 2.0, 2.2);
    if (t < KLIPP[5]) return lov(t - KLIPP[4], -6.6, 8.6, 1.35, 0.8, 2.0, 4.0);
    const v = clamp((t - KLIPP[5]) / (26.1 - KLIPP[5]), 0, 1), f = (1 - v) ** 0.8, ey = s.cy + 0.5, p = v * 7.2 + 0.5, q = f * 0.75; return [s.cx + q * Math.sin(p), ey + (3.3 - ey) * (1 - v) ** 1.25 + 0.25 * q * Math.sin(p) ** 2, 0.62 * Math.sin(p) * f, 0.45 * Math.sin(p * 0.5) * f];
  },
  // Den minste i lufta: hvert tap gir et rykk nedover og et ras i vingene
  heltPos(t) { const q = t - 5.4; let y = Y(131.2) + 0.16 * Math.sin(q * 1.9), roll = 0.1 * Math.sin(q * 1.3), n = 0; for (const [i, a] of TAP.entries()) if (t > a) { const u = t - a, e = Math.exp(-u * 3); y -= 0.2 * u * 5 * e; roll += (i % 2 ? 1 : -1) * 0.6 * e * Math.sin(u * 11); n++; } y -= 0.28 * Math.max(0, t - 8.6) ** 2; return { x: 20 + q * 2.4, y, z: 0, roll, n }; },
  introCam() {
    const t = this.cut.t, c = this.cam, E = this.level.end, s = this.sim, asp = this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight), W = clamp(1.5 / asp, 1, 1.9), sm = (a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, L = (p, q, k) => p + (q - p) * k; let x, y, d;
    if (t < 5.4) { const k = sm(2.2, 5.4); x = E.x + 0.25 + 0.9 * k; y = E.y + 0.05 + 0.75 * k; d = 7.4 + 2.4 * k - 0.12 * Math.min(t, 2.2); }
    else if (t < 10.8) { const h = this.heltPos(t); x = h.x + 0.45 - 0.25 * sm(8, 10.8); y = Y(131.15) + (h.y - Y(131.15)) * 0.45; d = 4.9 - 0.9 * sm(5.4, 9); }
    else if (t < KLIPP[2]) { const k = sm(14.0, 15.8); x = E.x + 0.55 + 0.35 * k; y = E.y + 0.05 - 0.55 * k; d = 5.6 - 0.6 * sm(10.8, 14.6) + 0.5 * k; }
    else if (t < KLIPP[5]) { const i = t < KLIPP[3] ? 2 : t < KLIPP[4] ? 3 : 4, u = t - KLIPP[i], [cx, cy, cd] = [[0.4, Y(238.1), 9.4], [0.8, Y(162.6), 8.8], [-7.0, 7.7, 9.6]][i - 2]; x = cx + 0.12 * u; y = cy - (i === 4 ? 0.8 : 1.2) * u; d = cd - 0.22 * u; }
    else { const g = sm(KLIPP[5], 26.0), h = sm(30.7, 34.3); x = L(s.cx + 0.15, s.cx * 0.82, h); y = L(1.9 - 0.95 * g, 3.4, h); d = L(6.4 - 1.4 * g - 0.3 * sm(26, 28), 20, h); }
    c.x = c.bx = x; c.y = c.by = y; c.dist = d * W; c.ox = Math.sin(t * 0.3) * 0.25; c.oy = 0.25; c.roll = 0; this.titleK = 0; this.shake = 0; this.flash *= 0.94; this.dawn = 0; this.z = 0;
    let sl = 0; for (const q of KLIPP) sl = Math.max(sl, 1 - Math.abs(t - q) / 0.24); this.slor(clamp(sl * 1.25, 0, 1));
  },
  drawIntro(it) {
    const t = this.cut.t, E = this.level.end, W = [1, 0.98, 0.94, 1], S = (a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
    const flokk = (i, q, ox, oy, oz, k) => { const F = SLOT[i], a = 0.35 + 0.65 * clamp(0.6 + Math.sin(q * 1.9 + i * 2.3) * 1.6, 0, 1); tegnFugl(it, { x: ox + F[0], y: oy + F[1] + 0.12 * Math.sin(q * 1.4 + i), z: oz + F[2], yaw: 0.42, pitch: 0.2, slag: q * 18 + i * 1.9, amp: a, k }); };
    if (t < 5.4) { // 1: flokken letter fra reiret, én etter én, og samler seg i formasjon
      for (let i = 0; i < 5; i++) {
        const a = SETE[i], sx = E.x + Math.cos(a) * 1.28, sz = -0.4 + Math.sin(a) * 0.8, sy = E.y - 0.5, q0 = t - TAKEOFF[i], pos = (q) => { const e = clamp(q / 2.4, 0, 1), m = e * e * (3 - 2 * e), T = q + TAKEOFF[i] - 3; return [L3(sx + 1.3 * q + 0.9 * q * q, E.x + 2.6 + 3.1 * T + SLOT[i][0], m), L3(sy + 2.1 * q - 0.25 * q * q, E.y + 1.2 + 0.8 * T + SLOT[i][1], m), L3(sz - 0.5 * q, -2.6 - 1.9 * T + SLOT[i][2], m)]; };
        if (q0 < 0) { const duk = clamp((q0 + 0.22) / 0.22, 0, 1), y0 = i % 2 ? -2.5 : -0.5; tegnFugl(it, { x: sx, y: sy - 0.05 * duk, z: sz, yaw: y0 + (-0.35 - y0) * S(TAKEOFF[i] - 0.75, TAKEOFF[i] - 0.4), pitch: 0.42 - 0.25 * duk, slag: null, hode: blikk(t, i + 1), k: 1.15 }); continue; }
        const p = pos(q0), r = pos(q0 + 0.03), v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; tegnFugl(it, { x: p[0], y: p[1], z: p[2], yaw: Math.atan2(-v[2], v[0]), pitch: Math.atan2(v[1], Math.hypot(v[0], v[2])) * 0.8, slag: 1.3 + q0 * 19, amp: 1, k: 1.15 });
      }
      const q = t - 4.45, x0 = E.x + 0.35, up = clamp((t - 3.7) / 0.35, 0, 1), hop = Math.sin(up * Math.PI) * 0.16 + up * 0.14; // den minste henger etter
      if (q < 0) tegnFugl(it, { unge: true, x: x0 + 0.45 * up, y: E.y - 0.66 + hop, z: 0.12 + 0.3 * up, yaw: -0.55, pitch: 0.38, slag: up > 0 && up < 1 ? t * 26 : null, amp: 0.7, hode: t > 2.2 ? [0.35, 0.25] : blikk(t, 9), k: 1.15 });
      else tegnFugl(it, { unge: true, x: x0 + 0.45 + 1.1 * q + 1.5 * q * q, y: E.y - 0.52 + 1.5 * q + 0.1 * Math.sin(q * 9), z: 0.42 - 0.6 * q, yaw: -0.2, pitch: 0.55 - 0.2 * q, slag: 1.3 + q * 27, k: 1.15 });
    } else if (t < 10.8) { // 2: tett på den minste. Flokken blir mindre, fjærene færre
      const h = this.heltPos(t), q = t - 5.4, sli = Math.max(0, t - 6.4); for (let i = 0; i < 5; i++) flokk(i, t, h.x + 4.2 - 0.25 * q + 0.35 * q, 133.0 + 0.22 * q, -9 - 2.9 * q, 1.15);
      for (let i = 0; i < 9; i++) { const z = -3.5 - (i % 4) * 2.2, w = 26 + -z * 2, x = h.x - w / 2 + ((((i * 7.3 - q * (3.4 - (i % 3) * 0.5)) % w) + w) % w); it('skydott', mat(x, 129.3 + (i % 5) * 1.15 - (z < -8 ? 0.6 : 0), z, 0, 0.8 + (i % 3) * 0.45), [1, 1, 1, 1], [0.12, 0, 0, 1]); }
      const stil = (T) => { const p = this.heltPos(T), Q = T - 5.4, l = Math.max(0, T - 6.4), siste = TAP.findLast((a) => a < T), ser = siste === undefined ? 0 : Math.sin(clamp((T - siste) / 0.55, 0, 1) * Math.PI); return { unge: true, x: p.x, y: p.y - 0.17, z: 0, yaw: -0.38, pitch: 0.14 + 0.25 * clamp((T - 8) / 2.4, 0, 1), roll: p.roll, slag: Q * 17 + l * l * 1.0, amp: 0.85 + 0.15 * clamp((T - 7) / 2, 0, 1), penner: 1 - (p.n * 2) / 22, hode: [0.08 + 0.2 * clamp((T - 8.6) / 1.4, 0, 1) - 0.12 * ser, 1.1 * ser], k: 1.15 }; }; // den snur seg etter hver fjær den mister
      tegnFugl(it, stil(t)); TAP.forEach((a, n) => { if (t < a || t - a > 3.5) return; const o = stil(a - 0.001); for (const [i, sd] of ryker(n)) tegnLos(it, o, i, sd, t - a, 2.4); });
    } else if (t < KLIPP[2]) { // 3: hjem igjen. Den lander, ser etter de andre, og mister den siste
      const k = clamp((t - 10.8) / 1.5, 0, 1), e = 1 - (1 - k) ** 2.2, x1 = E.x + 0.5, x = x1 + 3.4 * (1 - e), y = E.y - 0.5 + 1.7 * (1 - k) ** 1.4 * (1 - 0.25 * Math.sin(k * Math.PI)) + 0.05 * Math.sin(t * 13) * (1 - k), land = clamp((t - 12.3) / 0.35, 0, 1), snu = S(12.9, 13.2), ned = S(14.0, 14.5), rist = t > 13.45 && t < 13.85 ? Math.sin(t * 60) : 0;
      for (let i = 0; i < 5; i++) flokk(i, t, E.x + 3.4 + 0.5 * (t - 12), E.y + 1.5 + 0.1 * (t - 12), -20 - 1.6 * (t - 12), 1.15);
      if (k < 1) tegnFugl(it, { unge: true, x, y, z: 0.42 - 0.5 * (1 - e), yaw: -2.65, pitch: 0.2 + 0.5 * S(11.6, 12.2), roll: 0.12 * Math.sin(t * 5) * (1 - k), slag: t * 25, penner: 0.27, k: 1.15 });
      else tegnFugl(it, { unge: true, x: x1, y: E.y - 0.5 - 0.05 * Math.sin(land * Math.PI), z: 0.42, yaw: -2.65 + 2.1 * snu, pitch: 0.36 - 0.12 * ned, roll: rist * 0.1 + (t > 12.7 ? 0.018 * Math.sin(t * 47) : 0), penner: 0.2, slag: null, hode: t < 12.9 ? [0.05, 0] : [0.35 * snu - 0.95 * ned, 0.3 * snu * (1 - ned)], k: 1.15 });
    }
    if (t > 13.7 && t < 26.1) { const f = this.fallen(t), z = t < KLIPP[2] ? 0.42 + 0.35 * clamp((t - 13.7) / 0.8, 0, 1) : t < KLIPP[5] ? 0.75 : 0.72 - 0.6 * S(24.8, 26.1), v = S(25.2, 26.1), k = t < KLIPP[2] ? 0.36 * S(13.7, 14.1) + 0.06 : t < KLIPP[5] ? 0.62 : 0.52; it('dunk', mat(f[0] - 0.2 * (1 - v) * k, f[1], z, (0.12 + f[2]) * (1 - v) + 1.45 * v, k, k, k, f[3] * (1 - v)), W, [0.1, 0, 0, 1]); }
  },

  // Slutten: den minste sitter der ennå. Jo flere fjær du har med, jo bedre flyr den, og jo mer har den å si
  giftStep(dt) {
    const g = this.gift, t0 = g.t; g.t += dt; const t = g.t, at = (q) => t0 < q && t >= q, n = g.n, G = this.sim.grad, reise = G > 2 ? 3.4 : G ? 2.2 : 0.1;
    const svar = [
      [[12.4, 'One. It turned it over, in case there were more on the back.', 3.6], [16.4, 'It said thank you. The way you say it for socks.', 3.4], [20.2, 'Jump. It is going to try.', 5]],
      [[12.4, `${n}. It counted them twice. It was polite about it.`, 3.4], [16.2, 'It can almost fly now. Almost is a kind of flying.', 3.2], [19.8, 'Jump. Hold on tight. One of you should.', 5]],
      [[12.6, `${n} feathers. It tried the left wing. Then the right. Both of them worked.`, 3.8], [16.8, 'It did not say anything. But it moved over, so there was room.', 3.4], [20.6, 'Jump. This time someone is holding you.', 5]],
      [[13.4, `${n}. It had given up on most of them.`, 3.2], [17.0, 'It put its forehead against yours. You are mostly forehead.', 3.6], [21.0, 'Jump. This time someone is holding you.', 5]],
      [[13.4, 'Twenty-five. Every single one. It had stopped counting. You had not.', 4], [17.8, 'It has never looked like this. Not even before.', 3.4], [21.6, 'Jump. It knows the way.', 5]]][G]; g.klar = svar[2][0] + 0.4;
    [[0.6, 'The smallest one was still there.', 2.6], [3.6, 'It looked at the feather on your head.', 2.6], [6.6, 'Oh.', 1.4], ...svar].forEach(([q, s, d]) => { if (at(q)) this.nar.tell(s, d); });
    if (at(8.4)) { this.klump.bare = true; this.klump.joy = 0; } for (let i = 0; i < n; i++) { if (at(8.4 + (i / n) * reise)) this.snd.hiss(1300, 0.12, 0.16, { q: 1.2 }); if (at(9.3 + (i / n) * reise)) { this.snd.climb(i); g.wing = (i + 1) / 24; } }
    const h = 9.6 + reise; if (at(h)) { if (!G) { this.snd.tomt(); this.burst(2, g.x, g.y, { v: 1, life: 1.6, c: [1.2, 1.1, 1], s: 0.03, t: 5 }); } else { this.snd.finale(); this.flash = 0.12 + 0.08 * G; this.klump.joy = 3; for (let i = 0; i < G; i++) this.ring({ x: g.x, y: g.y, nx: 0, ny: 1 }, 1.6 + i * 1.3, true); this.burst(16 * G, g.x, g.y, { v: 2 + G, life: 3, c: [1.7, 1.5, 1.2], s: 0.055, t: 5 }); } }
    if (G === 4 && t > h && Math.random() < dt * 24) this.burst(1, g.x + (Math.random() - 0.5) * 1.4, g.y + Math.random(), { v: 0.7, life: 1.4, c: [2.6, 1.9, 0.7], s: 0.025, t: 5 }); if (t > g.klar + 9) g.t = g.klar + 1; if (t > g.klar && !this.nar.t) this.nar.tell('Space to jump.', 3);
  },
  // Veien ned. Få fjær: den slår, hoster og mister taket. Alle: den har aldri fløyet så godt
  flukt(dt) {
    const s = this.sim, G = s.grad, y = s.cy, ft = s.featherT, L = [
      [[2.9, 'It is trying.'], [Y(200), 'It would like you to know that you are heavy.'], [Y(140), 'It has asked twice if you are nearly there.'], [Y(82), 'That was a wing cramp. It has only the one feather to blame.'], [Y(30), 'The ground. It has missed the ground.']],
      [[2.4, 'It is going fine. Do not look down. It is.'], [Y(185), 'There is a system to this. It is not a good system.'], [Y(112), 'Left is mostly optional.'], [Y(30), 'Nearly there. Bend whatever you have instead of knees.']],
      [[2.6, 'There. Two wings, one blob.'], [Y(172), 'You spent a long time on this bit. It is gone already.'], [Y(84), 'The others have seen you.']],
      [[2.6, 'It had forgotten how quiet it is up here.'], [Y(172), 'Everything you fought your way up, all at once.'], [Y(112), 'The flock has turned round.'], [Y(55), 'It is showing off now. Let it.']],
      [[5.4, 'Once around the moon. It has wanted to do that for years.'], [Y(190), 'All of this, you climbed.'], [Y(130), 'They all came back. Every one of them.'], [Y(60), 'It is not carrying you. You are flying together.']]][G];
    const l = L[this.linjer]; if (l && (this.linjer === 0 ? ft > l[0] : y < l[0])) { this.linjer++; this.nar.tell(l[1], 3.6); }
    this.vs = (this.vs || 0) - dt; if (ft > [2.7, 1.5, 0.7, 0, 0][G] && this.vs < 0) { this.vs = [0.16, 0.24, 0.5, 0.75, 0.9][G]; this.snd.hiss(620 - 60 * G, 0.12, 0.14, { q: 0.7 }); }
    if (s.napp > 0.6 && !this.nappet) { this.nappet = true; this.snd.nei(1.2); this.klump.hit(6, 0, -1); this.burst(4, s.cx, s.cy + 0.6, { v: 2, life: 1.6, c: [1.2, 1.1, 1], s: 0.03, t: 5 }); } if (!(s.napp > 0.2)) this.nappet = false;
    if (G > 2 && Math.random() < dt * (G === 4 ? 40 : 14)) this.burst(1, s.cx + (Math.random() - 0.5) * 1.6, s.cy + 0.5, { v: 0.5, life: 1.8, c: G === 4 ? [2.6, 1.8, 0.6] : [1.4, 1.3, 1.1], s: 0.03, t: 5 });
  },
  // Hjemme igjen. Skiltet får siste ord
  hjemStep(dt) {
    const t0 = this.landT || 0; this.landT = t0 + dt; const t = this.landT, G = this.sim.grad, at = (q) => t0 < q && t >= q;
    [[[1.6, 'It landed. In a way.', 2.6], [4.8, 'It kept the feather. It is a small bird, with small thanks.', 3.6]], [[1.6, 'Everybody is alive. It checked.', 2.6], [4.8, 'It gave you one back. The bent one.', 3.4]], [[1.6, 'It gave one back. So you would know the way.', 3.4]], [[1.6, 'It gave you the nicest one. It pretended not to choose.', 3.6]], [[1.4, 'It gave you the first one. The one that fell on you.', 3.4], [5.4, 'It turns out you were a bird of some kind after all.', 3.6]]][G].forEach(([q, s, d]) => { if (at(q)) this.nar.tell(s, d); });
    if (at(0.6) && !G) this.snd.bird(); if (at(3.4) && G) this.snd.bird(); if (at(G === 4 ? 4.2 : 3.6)) { this.snd.zap(); this.flash = 0.1; if (G === 4) this.snd.finale(); } if (at(9.2)) { document.body.dataset.mode = 'slutt'; setTimeout(() => document.getElementById('igjen').focus(), 700); }
    if (G === 4 && t > 4.4 && Math.random() < dt * 7) { const x = -11 + Math.random() * 14, y = 5 + Math.random() * 5, c = [[2.6, 1.7, 0.5], [2.4, 0.5, 0.8], [0.6, 2, 1.7]][Math.floor(Math.random() * 3)]; this.burst(24, x, y, { v: 5, life: 1.3, c, s: 0.04, t: 5 }); this.snd.pop(); }
  },
  skilt(it, fl) {
    const G = this.sim.grad, t = this.landT || 0, ferdig = this.landedCam && t > 3.6, bytt = this.landedCam && t > 3.0 && t < 4.6, f = bytt ? (Math.sin(t * 70) > 0.2 ? 1 : 0.06) : fl, c = [1, 0.23, 0.07, 1]; it(ferdig && G === 4 ? 'neonfugl' : 'neon', mat(-10.7, 5.2, -2.62, 0, 1.0), ferdig && G === 4 ? [1, 0.55, 0.12, 1] : c, [2.6 * f, 0, 0, 1]);
    it(ferdig && G < 2 ? ['neonen', 'neonnoen'][G] : 'neonu', mat(-10.7, 5.2, -2.62, 0, 1.0), c, [2.6 * (bytt ? f : fl), 0, 0, 1]);
  },
  drawFriend(it, near, t) {
    const s = this.sim, E = this.level.end, g = this.gift, G = s.grad, fly = (o) => tegnFugl(it, { unge: true, k: 1.45, penner: Math.min(1, g ? g.wing : 1), farge: G === 4 ? [1.5, 1.28, 0.86, 1] : undefined, glod: G === 4 ? 0.16 : 0, ...o }); if (this.cut) return;
    if (s.feather) { // den bærer deg
      const T = this.landT || 0, x = s.cx, y = s.cy + 0.36, z = this.z + 0.1, ut = s.featherT < [2.7, 1.5, 0.7, 0, 0][G], dir = s.p.vx < -0.2 ? -2.72 : -0.42;
      if (!this.landedCam) { this.fdir = (this.fdir ?? dir) + (dir - (this.fdir ?? dir)) * 0.08; fly({ x, y: y + 0.04 * Math.sin(t * 15), z, yaw: this.fdir, pitch: ut && G < 3 ? -0.9 : 0.12 - clamp(s.p.vy, -8, 6) * 0.03, roll: Math.sin(t * 7) * 0.4 * (1 - G / 3) * (G < 3 ? 1 : 0), slag: ut && G < 2 ? t * 48 : t * [38, 30, 21, 16, 12][G], amp: G > 2 ? 0.55 + 0.45 * Math.sin(t * 1.3) ** 2 : 1, hode: G ? [0, 0] : [0.2 * Math.sin(t * 9), 0.4 * Math.sin(t * 5)] }); return; }
      const X = x + 1.5; if (!G) { const op = clamp((T - 2.4) / 0.5, 0, 1); fly({ x: X, y: 0.02 + 0.24 * (1 - op), z, yaw: -2.6, pitch: 0.3 * op, roll: Math.PI * (1 - op), slag: op < 1 ? T * (T < 1.4 ? 12 : 3) : null, amp: 0.5, hode: op < 1 ? [0, 0] : T > 4.6 ? [-0.5, 0.4 * Math.sin(t * 1.4)] : [0.1, 0.9], bein: true }); if (op >= 1) it('dunk', mat(X - 0.5, 0.06, z + 0.35, 0.1, 0.42), [1, 0.98, 0.94, 1], [0.1, 0, 0, 1]); return; }
      const e = clamp(T / 1.1, 0, 1); fly({ x: x + 1.5 * e, y: 0.02 + (y - 0.02) * (1 - e) + 0.9 * Math.sin(e * Math.PI), z, yaw: e < 1 ? -0.42 : -2.6, pitch: e < 1 ? 0.2 : 0.34, slag: e < 1 ? t * 20 : null, hode: e < 1 ? [0, 0] : T < 3 ? [-0.5 * Math.sin(clamp((T - 1.2) / 0.8, 0, 1) * Math.PI), 0.4] : blikk(t, 7) });
      const u = clamp((T - 1.9) / 2.3, 0, 1); if (u > 0 && u < 1) { const w = Math.sin(u * 9); it('dun', mat(X + (s.cx - X) * u + w * 0.35 * (1 - u), 0.6 + 2.3 * Math.sin(u * Math.PI) + (s.cy - 0.2) * u, z + 0.5, 0.6 + w * 0.6, 0.55, 0.55, 0.55, u * 2), G === 4 ? [1.6, 1.25, 0.6, 1] : [1.1, 1.05, 0.95, 1], [0.35, 0, 0, 1]); } if (u >= 1 && this.klump.bare) { this.klump.bare = false; this.klump.hit(5, 0, 1); this.klump.joy = 3; this.klump.flap = 1; this.snd.dun(); this.burst(24, s.cx, s.cy + 0.6, { v: 2.4, life: 2, c: [1.6, 1.4, 1], s: 0.04, t: 5 }); }
      return;
    }
    if (!near(E.y, 14)) return; const x = g ? g.x : E.x - 0.75, y = E.y - 0.5, h = 9.6 + (G > 2 ? 3.4 : G ? 2.2 : 0.1), prov = g && g.t > h && g.t < h + [1.2, 2, 2.4, 2.6, 3.4][G], opp = prov ? Math.sin(((g.t - h) / [1.2, 2, 2.4, 2.6, 3.4][G]) * Math.PI) * [0.05, 0.22, 0.6, 0.9, 1.5][G] : 0;
    fly({ x: x + (g && !G ? 0.012 * Math.sin(t * 40) : 0), y: y + opp, z: 0.25, k: 1.3, yaw: s.cx < x ? -2.72 : -0.42, pitch: 0.34, slag: prov ? t * [34, 28, 21, 18, 15][G] : null, penner: g ? g.wing : 0, farge: G === 4 && g?.t > h ? [1.5, 1.28, 0.86, 1] : undefined, glod: G === 4 && g?.t > h ? 0.16 : 0, hode: g && g.t > 3.4 && g.t < 8 ? [-0.25, 0.5] : g && !G && g.t > 12.4 && g.t < 16 ? [0.35, 0.5 * Math.sin(t * 2)] : blikk(t, 5) });
    if (g) { const R = G > 2 ? 3.4 : G ? 2.2 : 0.1; for (let i = 0; i < g.n; i++) { const u = (g.t - 8.4 - (i / g.n) * R) / 0.9; if (u <= 0 || u >= 1) continue; const k = u * u * (3 - 2 * u), X = this.klump.mid[0], Y = this.klump.mid[1] + 0.4, a = u * 6.283 + i; it('dun', mat(X + (x - X) * k + Math.sin(a) * 0.7 * Math.sin(u * Math.PI), Y + (y + 0.2 - Y) * k + Math.sin(u * Math.PI) * (1.2 + 0.3 * (i % 5)), 0.7 + Math.cos(a) * 0.4 * Math.sin(u * Math.PI), u * 5 + i, 0.45), G === 4 ? [1.5, 1.25, 0.7, 1] : [1.1, 1.05, 0.95, 1], [0.4, 0, 0, 1]); } }
  },

  // --- Første gang du deler deg: en rask film som viser hva det er godt for --------------------------------
  // Delingen skjer på ekte der du står. Så klippes det til den første knappen, der fysikken spilles ut for ekte, og tilbake til nøyaktig samme tilstand
  // Et mørkt slør mellom klippene
  slor(k) { if (k === this.slorK) return; this.slorK = k; document.getElementById('slor').style.opacity = k; },
};
