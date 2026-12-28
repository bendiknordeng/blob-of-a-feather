// Snoren: hele turen langs kanten av skjermen, fra skraphaugen til månen. Du henger i den der du er. Blandes inn i Game.
import { ZONES, TOPP } from './level.js';
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const O = '#e58a4a', K = '#f6ecd6', T = '#5fb3a8', R = '#d9486e', G = '#e9c46a', B = '#3b78b8', N = '#1b2a33';
const tagg = (n, r, q, x = 20, y = 20) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, d = i % 2 ? q : r; return `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`; }).join(' ');
const sky = (y, f) => `<path d="M9 ${y + 8}a6 6 0 0 1 1-11.5a8 8 0 0 1 15-2a6.5 6.5 0 0 1 6 13.5Z" fill="${f}"/>`;
export const BILDE = {
  skrap: `<rect x="8" y="19" width="14" height="13" rx="1.5" fill="${O}" transform="rotate(-8 15 25)"/><circle cx="26" cy="25" r="7" fill="none" stroke="${N}" stroke-width="5"/><rect x="13" y="9" width="10" height="9" rx="1.5" fill="${T}" transform="rotate(12 18 13)"/>`,
  verk: `<polygon points="${tagg(9, 14, 10)}" fill="${O}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="20" r="4.5" fill="${N}"/>`,
  klokke: `<circle cx="20" cy="20" r="13" fill="${K}" stroke="${G}" stroke-width="3.5"/><path d="M20 12v8l6 4" fill="none" stroke="${N}" stroke-width="2.8" stroke-linecap="round"/>`,
  tak: `<rect x="24" y="9" width="6" height="12" fill="${N}"/><path d="M5 23 20 10 35 23Z" fill="${R}"/><rect x="10" y="22" width="20" height="10" fill="${K}"/><rect x="17" y="25" width="6" height="7" fill="${G}"/>`,
  ledning: `<path d="M3 10q17 8 34 0" fill="none" stroke="${N}" stroke-width="2.5"/><circle cx="20" cy="24" r="8.5" fill="${G}"/><rect x="16.5" y="12.5" width="7" height="6" rx="1" fill="${N}"/>`,
  himmel: sky(20, '#fff'),
  torden: `${sky(15, '#6d75a3')}<path d="M21 21 14 30h5l-2 7 9-10h-5l3-6Z" fill="${G}"/>`,
  trekk: `<path d="M5 24q9 7 18 1l5-12q1-4 5-3l4 2-5 1q0 13-8 17-11 4-19-6Z" fill="#fff"/><path d="M11 23Q14 11 24 10q-3 9-6 15Z" fill="#a89c8c"/>`,
  boble: `<g fill="#bfe6f7" fill-opacity=".55" stroke="#fff" stroke-width="1.8"><circle cx="16" cy="24" r="9"/><circle cx="28" cy="14" r="5.5"/><circle cx="29" cy="28" r="3.2"/></g>`,
  nordlys: `<path d="M5 30Q11 6 18 19T35 7v8Q27 27 20 25T5 34Z" fill="#54e0a0"/><path d="M8 34Q17 20 23 28T36 18v6Q28 35 22 33T8 37Z" fill="#a45ad8"/>`,
  stjerner: `<path d="M8 30 18 21 31 12" stroke="${K}" stroke-width="1.5" stroke-dasharray="2 2.5"/><polygon points="${tagg(5, 8, 3.6, 29, 13)}" fill="${G}"/><polygon points="${tagg(5, 6, 2.7, 17, 22)}" fill="${G}"/><polygon points="${tagg(5, 4, 1.8, 8, 31)}" fill="${G}"/>`,
  bane: `<circle cx="20" cy="20" r="8.5" fill="#8a68cc"/><ellipse cx="20" cy="20" rx="16" ry="4.5" fill="none" stroke="${G}" stroke-width="2.5" transform="rotate(-20 20 20)"/><path d="M12 18a8.5 8.5 0 0 1 16-2.5l-8 3Z" fill="#8a68cc"/>`,
};
const FJ = '<svg viewBox="0 0 10 22"><path d="M5 21C4 15 0 12 2 6 3 3 5 1 7 1c2 5 2 11-2 20Z"/></svg>';

export const snor = {
  lagSnor() {
    const e = $('snor'); this.sonY = (h) => (1 - clamp(h, 0, TOPP) / TOPP) * 100;
    e.innerHTML = `<svg class="traad"><path/></svg><div class="maane"><svg viewBox="0 0 60 40"><path d="M4 6A26 26 0 0 0 56 6 30 22 0 0 1 4 6Z" fill="#ffe6a8"/><path d="M19 23q11 7 22 0l-3 5q-8 4-16 0Z" fill="#9a6b3c"/><circle cx="30" cy="19" r="4" fill="#fff"/><path d="m34 19 4 1-4 1Z" fill="#f08a32"/></svg></div>${ZONES.map((z, i) => { const y1 = ZONES[i + 1]?.y ?? TOPP, y0 = Math.max(0, z.y); return `<div class="lapp ${i % 2 ? 'v' : 'h'}" style="top:${this.sonY((y0 + y1) / 2)}%;--v:${(i * 37) % 9 - 4}deg"><svg viewBox="0 0 40 40">${BILDE[z.id]}</svg><span><b></b><em>${FJ}${FJ}</em><u></u></span></div>`; }).join('')}<div class="best"></div><div class="jeg"><svg viewBox="0 0 40 44"><path d="M21 13C20 8 17 7 19 1c5 3 5 8 3 12Z" fill="#fff"/><path d="M3 34C1 18 10 12 20 12s19 6 17 22c0 6-34 6-34 0Z" fill="#a3bd3f"/><ellipse cx="14" cy="25" rx="2.6" ry="4" fill="#14181a"/><ellipse cx="26" cy="25" rx="2.6" ry="4" fill="#14181a"/><path d="M17 32q3 2.5 6 0" fill="none" stroke="#14181a" stroke-width="1.8" stroke-linecap="round"/></svg><i></i></div>`;
    this.snorE = { e, sti: e.querySelector('path'), jeg: e.querySelector('.jeg'), best: e.querySelector('.best'), m: e.querySelector('.jeg i'), lapper: [...e.querySelectorAll('.lapp')], y: this.sim.cy, v: 0, b: 0, bv: 0, t: 0 };
  },
  // Hvilke områder du kjenner, hvilke fjær du har, og på slutten hvor lang tid hvert av dem tok
  kart(tider) {
    const s = this.sim, S = this.stats, sp = S.split || {}; this.snorE.lapper.forEach((l, i) => {
      const z = ZONES[i], sett = i === 0 || S.best > z.y || sp[i] !== undefined || this.wins > 0; l.classList.toggle('ny', !sett); l.classList.toggle('her', i === this.zoneI && !tider); l.querySelector('b').textContent = sett ? z.name : '?'; [...l.querySelectorAll('em svg')].forEach((f, q) => f.classList.toggle('har', s.got.has(i * 2 + q)));
      const a = i ? sp[i] : 0, b = sp[i + 1] ?? (i === ZONES.length - 1 ? S.time : undefined); l.querySelector('u').textContent = tider && a !== undefined && b !== undefined ? tider(b - a) : '';
    });
  },
  visSnor(sek) { this.snorE.t = Math.max(this.snorE.t, sek); this.kart(); },
  snorStep(dt) {
    const S = this.snorE, s = this.sim, mode = this.mode, meny = mode === 'pause' || document.body.dataset.mode === 'slutt'; if (this.faller) S.t = Math.max(S.t, 2.2); S.t = Math.max(0, S.t - dt); const vis = meny || (S.t > 0 && mode === 'spill' && !this.gap); if (vis !== S.vis) { S.vis = vis; S.e.classList.toggle('vis', vis); if (vis && !meny) this.kart(); } if (!vis) return;
    const h = Math.min(0.033, dt), y0 = S.y, W = S.e.clientWidth, H = S.e.clientHeight; S.y += (s.cy - S.y) * Math.min(1, dt * 9); const fart = (S.y - y0) / Math.max(0.004, dt); S.bv += (-S.b * 160 - S.bv * 5 + clamp(fart, -40, 40) * 6) * h; S.b = clamp(S.b + S.bv * h, -9, 9); // snoren dirrer når du faller
    const x = W - 38, py = (this.sonY(S.y) / 100) * H, d = 9 + S.b; S.sti.setAttribute('d', `M${x} -60Q${x + S.b * 0.6} ${py * 0.55} ${x - d} ${py}Q${x + 5} ${py + (H - py) * 0.4} ${x} ${H + 60}`); S.jeg.style.transform = `translate(${x - d}px, ${py}px) rotate(${(S.b * 2.4).toFixed(1)}deg)`; S.m.textContent = `${Math.max(0, Math.round(s.cy - 0.3))} m`; S.best.style.top = `${this.sonY(this.stats.best)}%`; S.best.hidden = this.stats.best < s.cy + 6;
  },
};
