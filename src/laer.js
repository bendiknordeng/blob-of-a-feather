import { mat } from './geo.js';
// Opplæringen: hver bevegelse læres idet du trenger den. Kameraet går inn, tida bremser, og tastene på skjermen følger fingrene dine. Blandes inn i Game.
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const V = ['←', 'x', -1], H = ['→', 'x', 1], OPP = ['↑', 'y', 1], NED = ['↓', 'y', -1], SP = ['Space', 'j'], E = ['E', 'e'], Q = ['Q', 'q'];
const MELLOM = '<svg viewBox="0 0 40 16" aria-hidden="true"><path d="M3 3v9h34V3" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>Space';
const luft = (s) => !s.grip && !s.sling && !s.sq && !s.pipe && !s.bo && !s.feather, har = (L, k) => L.ev.find((e) => e.k === k);
// Sekunder til du lander, eller -1. Trampoliner og portaler teller ikke: der skal du bare falle. Med redd bare gulv du klasker i
const treff = (s, redd) => { const e = { ...s.p, gummi: false }; for (let i = 1; i < 90; i++) { const x = e.x, y = e.y, hit = s.fly(e, s.t + i / 240, 1 / 240, s.input.x, true); if (e.klask > 0.5) return i / 240; if (e.gummi || Math.hypot(e.x - x, e.y - y) > 1) return -1; if (hit || e.vy > s.p.vy * 0.5) return redd ? -1 : i / 240; } return -1; };
const LEK = {
  slynge: { tast: [SP], tekst: 'Hold to grab the spool', sakte: 0.07, dist: 12, naar: (g, s) => (luft(s) && !s.half && s.reach() >= 0) || (s.grip && s.still > 0.15 && s.bakkesnelle() >= 0),
    steg(g, s, L) { if (!L.to) { L.sakte = s.grip ? 1 : 0.07; if (s.grip && s.bakkesnelle() >= 0 && L.t < 12) return 0; if (s.sling) { L.to = true; L.sakte = 0.6; $('laer').style.setProperty('--opp', '6vh'); g.laerTekst('Let go to sling'); } else if (s.grip || (L.t > 0.4 && s.reach() < 0)) return 'av'; } else { L.k = s.charge; if (har(L, 'slynget')) return 'ok'; if (!s.sling) return 'av'; } } },
  redd: { tast: [SP], tekst: 'Press just as you land', sakte: 0.14, dist: 13, forsok: 3, naar: (g, s) => luft(s) && !s.p.sail && s.p.vy < -13 && s.top - s.cy > 8 && (L => L > 0.12 && L < 0.32)(treff(s, true)),
    steg(g, s, L) { if (har(L, 'reddet')) return 'ok'; if (s.grip || har(L, 'knust') || har(L, 'portal')) return 'av'; if (s.sq) return s.sq.slam ? 0 : 'av'; const q = treff(s, true); if (q < 0) return 'av'; if (q > 0) { L.k = clamp(1 - q / 0.3, 0, 1); if (q < 0.06 && !L.naa) { L.naa = true; g.laerTekst('Now!'); } } } },
  seil: { tast: [OPP], tekst: 'Hold to open the parachute', sakte: 0.12, dist: 14, naar: (g, s) => luft(s) && !s.half && !s.p.sail && s.sailT > 0 && g.zoneI >= 4 && s.p.vy < -2 && s.p.vy > -13 && treff(s) < 0 || luft(s) && !s.p.sail && s.p.vy < 1 && s.winds.some((w) => w.opp && (w.knapp === undefined || s.lit[w.knapp]) && s.cx > w.x0 && s.cx < w.x1 && s.cy > w.y0 && s.cy < w.y1),
    steg: (g, s, L) => (s.p.sail ? 'ok' : s.grip ? 'av' : 0) },
  luft: { etter: 'sikt', lav: true, tast: [SP], tekst: 'Once more, in the air', sakte: 0.08, dist: 11, forsok: 4, naar: (g, s) => luft(s) && !s.half && s.kicks > 0 && s.p.vy < 3 && s.p.vy > -4 && s.cy > g.restY + 0.9, steg: (g, s, L) => (har(L, 'luft') ? 'ok' : s.grip || s.sq ? 'av' : 0) },
  del: { tast: [E], tekst: 'Leave half of you on the button', dist: 9.5, naar: (g, s) => s.grip && !s.half && s.buttons.some((b) => ['a', 'c', 'd'].includes(b.id) && g.nar.seen.has('k' + b.id) && Math.hypot(b.x - s.cx, b.y - s.cy) < 0.75),
    steg(g, s, L) { if (har(L, 'del')) { g.nar.say('It stays, and it holds the button. You are small now: no air hop, no sling.', 2); return 'ok'; } if (!s.buttons.some((b) => Math.hypot(b.x - s.cx, b.y - s.cy) < 1.6)) return 'av'; } },
  kall: { tast: [E], tekst: 'Call the other half home', naar: (g, s) => s.grip && s.still > 0.35 && s.half?.st === 'ute' && Math.hypot(s.half.x - s.cx, s.half.y - s.cy) > 6 && (s.cy > 14 || s.cx > 4.6), begge: true, steg: (g, s, L) => (har(L, 'kall') || !s.half || L.t > 12 ? 'ok' : 0) },
  kryp: { lav: true, tast: [V, H], tekst: 'Hold to crawl. Keep holding to roll', dist: 12, naar: (g, s) => s.grip && s.cy < 3, steg(g, s, L, dt) { const m = s.moving ? clamp((s.rt || 0) / 0.95, 0, 1) : 0; L.k = Math.max(m, (L.k || 0) - dt * 1.6); if (m > 0.45) g.laerTekst('Keep holding'); if (har(L, 'sprett') || s.cy > 3) L.brutt = true; return m >= 0.98 || ((L.brutt || L.t > 12) && s.grip) ? 'ok' : 0; } },
  hopp: { etter: 'kryp', lav: true, tast: [SP], tekst: 'Hold to charge, let go to jump', dist: 14, naar: (g, s) => !!s.grip && s.cy < 12, steg(g, s, L) { L.k = s.charging ? s.charge : 0; const e = har(L, 'sprett'); if (!e) return 0; if (e.ext > 0.6) return 'ok'; g.laerTekst('Hold it a little longer'); L.ev.length = 0; } },
  sikt: { etter: 'hopp', lav: true, tast: [SP, V, H], tekst: 'Turn the aim while you hold', dist: 15, naar: (g, s) => !!s.grip && s.cy < 12, steg(g, s, L) { L.k = s.charging ? s.charge : 0; const e = har(L, 'sprett'); if (!e) return 0; if (Math.abs(Math.cos(e.a)) > 0.3) return 'ok'; L.ev.length = 0; } },
  slipp: { tast: [NED], tekst: 'Let go', naar: (g, s) => s.grip && s.still > 0.8 && !s.charging && s.cy > 20 && (s.grip.kind === 'peg' || s.golv < -0.5), steg: (g, s, L) => (!s.grip || L.t > 3.5 ? 'ok' : 0) },
  se: { tast: [Q, V, H], tekst: 'Hold to look around', naar: (g, s) => s.grip && g.zoneI >= 1 && s.still > 0.6 && s.golv > 0.5, steg(g, s, L, dt) { L.k = clamp((L.k || 0) + (g.look ? dt / 1.2 : 0), 0, 1); return L.k >= 1 || (L.t > 7 && !g.look) ? 'ok' : 0; } },
};

export const laer = {
  // På for nye spillere, av når du har rundet spillet, og alltid mulig å skru av og på
  bryter() { $('tut').checked = $('tut2').checked = this.opt.tut; $('tutav').checked = !this.opt.tut; },
  glemLaer() { for (const q of [...this.nar.seen]) if (q.startsWith('l:')) this.nar.seen.delete(q); this.laerN = {}; },
  laerHendelse(e) { this.laer?.ev.push(e); },
  laerTekst(s) { const e = $('laer').lastElementChild; if (e.textContent !== s) { e.textContent = s; e.classList.remove('ny'); void e.offsetWidth; e.classList.add('ny'); } },
  visLaer() {
    const e = $('laer'), id = this.laer?.id; document.body.classList.toggle('laerer', !!id); if (!id) { e.className = ''; return; }
    e.firstElementChild.innerHTML = LEK[id].tast.map((q) => `<kbd class="${q[0].length > 1 ? 'bred' : ''}"><span>${q[0] === 'Space' ? MELLOM : q[0]}</span></kbd>`).join(''); e.lastElementChild.textContent = LEK[id].tekst; e.className = `vis ${id}`;
  },
  laerStep(dt) {
    const s = this.sim, on = this.opt.tut && this.mode === 'spill' && !s.knust, seen = this.nar.seen; let L = this.laer; this.laerPause = Math.max(0, (this.laerPause || 0) - dt); if ($('kort').className) this.laerPause = 0.35; // navnet på området får stå alene
    if (!on && L) { this.laer = null; this.visLaer(); L = null; }
    if (on && !L) for (const [id, q] of Object.entries(LEK)) {
      if (seen.has('l:' + id) || (q.etter && !seen.has('l:' + q.etter)) || (q.lav && s.cy > 21) || (this.laerPause && !q.sakte) || !q.naar(this, s)) continue;
      this.laer = L = { id, t: 0, k: 0, ev: [], sakte: q.sakte ?? 1 }; this.visLaer(); this.snd.laer(0); break;
    }
    if (L) {
      const q = LEK[L.id]; L.t += dt;
      if (L.ferdig !== undefined) { L.ferdig += dt; if (L.ferdig > 0.75) { this.laer = null; this.laerPause = 0.5; this.visLaer(); } }
      else {
        const r = q.steg(this, s, L, dt), slutt = () => { seen.add('l:' + L.id); this.save(); };
        if (r === 'ok') { L.ferdig = 0; L.sakte = 1; L.k = 1; slutt(); $('laer').classList.add('ferdig'); this.snd.laer(1); this.ring({ x: s.cx, y: s.cy, nx: 0, ny: 1 }, 1.5, true); for (let i = 0; i < 16; i++) this.burst(1, s.cx, s.cy, { a: (i / 16) * 6.283, sp: 0.2, v: 4.2, life: 0.8, c: i % 2 ? [2.2, 1.7, 0.5] : [0.9, 2, 0.6], s: 0.045, t: 5 }); this.klump.joy = Math.max(this.klump.joy, 0.7); }
        else if (r === 'av') { const n = (this.laerN ||= {}); n[L.id] = (n[L.id] || 0) + 1; if (n[L.id] >= (q.forsok || 5)) slutt(); this.laer = null; this.laerPause = 0.4; this.visLaer(); }
      }
    }
    if (this.laer) { const R = this.ra || {}, e = $('laer').firstElementChild; LEK[this.laer.id].tast.forEach((q, i) => { const k = e.children[i], ned = this.vist ? !!this.vist[q[0]] : q[2] ? Math.sign(R[q[1]] || 0) === q[2] : !!R[q[1]]; if (k.ned !== ned) { k.ned = ned; k.classList.toggle('ned', ned); } }); e.style.setProperty('--k', (this.vist ? this.vist.k || 0 : this.laer.k || 0).toFixed(3)); }
    { const f = $('fokus'), i = this.laer && LEK[this.laer.id], v = !!(i && (i.dist || i.sakte) && this.laer.ferdig === undefined); if (f.v !== v) { f.v = v; f.classList.toggle('vis', v); } if (v) { const [x, y] = this.r.project(s.cx, s.cy + 0.2); f.style.setProperty('--x', `${(x * 100).toFixed(1)}%`); f.style.setProperty('--y', `${(y * 100).toFixed(1)}%`); } }
    this.sakte = (this.sakte ?? 1) + ((this.laer?.sakte ?? 1) - (this.sakte ?? 1)) * Math.min(1, dt * 16);
  },
  // En gjennomsiktig utgave av deg viser bevegelsen i en løkke, og tastene på skjermen trykkes i takt. Den gir seg idet du prøver selv
  tegnLaer(it, t) {
    const L = this.laer, s = this.sim, R = this.ra || {}; this.vist = null; if (!L || L.ferdig !== undefined || !s.grip || !['kryp', 'hopp', 'sikt'].includes(L.id)) return;
    if (R.x || R.j || R.y || s.charging) { L.ro = t; return; } if (t - (L.ro ?? -9) < 1.2) return; const u = (L.u = (L.ro ?? (L.ro = t - 1.2), t - L.ro - 1.2)) % 2.6, blob = (x, y, a, w, h) => { it('halv', mat(x, y, 0.1, a, 0.42 * w, 0.42 * h, 0.4), [0.6, 1, 0.42, 1], [0, 0, 0, 0.5]); for (const q of [-0.13, 0.13]) it('prikk', mat(x + q * Math.cos(a) + 0.08 * Math.sin(-a), y + q * Math.sin(a) + 0.08 * Math.cos(a), 0.42, a, 0.045, 0.08, 0.03), [0.9, 1, 0.7, 1], [0.4, 0, 0, 1]); }, y0 = s.cy + 0.14;
    if (L.id === 'kryp') { const k = clamp(u / 1.9, 0, 1), d = 4.6 * k * k, f = Math.sin((Math.min(u, 2.3) / 2.3) * Math.PI) > 0; if (f && u < 2.3) { blob(s.cx + d, y0, -d / 0.42, 1, 1); } this.vist = { '→': u < 1.9 }; return; }
    const a = L.id === 'sikt' ? 1.05 : Math.PI / 2, lad = clamp(u / 0.9, 0, 1), q = u - 0.95; this.vist = { Space: u < 0.92, k: u < 0.92 ? lad : 0, '→': L.id === 'sikt' && u > 0.25 && u < 0.8 };
    if (q < 0) { blob(s.cx, y0 - 0.1 * lad, 0, 1 + 0.12 * lad, 1 - 0.22 * lad); if (L.id === 'sikt') for (let i = 1; i < 6; i++) { const b = Math.PI / 2 + (a - Math.PI / 2) * clamp((u - 0.25) / 0.5, 0, 1); it('prikk', mat(s.cx + Math.cos(b) * (0.5 + i * 0.28), y0 + Math.sin(b) * (0.5 + i * 0.28), 0.2, b, 0.08 * (1 - i / 8), 0.05 * (1 - i / 8), 0.04), [0.8, 1, 0.5, 1], [0.4, 0, 0, 0.6]); } return; }
    const y = y0 + Math.sin(a) * 10.5 * q - 9 * q * q; if (y > y0 - 0.05 && q < 1.3) blob(s.cx + Math.cos(a) * 10.5 * q, y, 0, 0.9, 1.12);
  },
  // Kameraet under en leksjon: bare litt nærmere (ellers rykker bildet når den er over), eller begge halvdelene i samme bilde
  laerCam(tx, ty, td, dt, asp) { if (this.laer && this.laer.opp === undefined) { this.laer.opp = this.sim.cy < 3; $('laer').style.setProperty('--opp', this.laer.opp ? '29vh' : '13vh'); }
    const L = this.laer, q = L && LEK[L.id], s = this.sim, W = clamp(1.25 / asp, 1, 1.75); this.lk = (this.lk || 0) + ((q && (q.dist || q.begge) && L.ferdig === undefined ? 1 : 0) - (this.lk || 0)) * Math.min(1, dt * 1.8);
    if (q?.begge && s.half) { const h = s.half, d = Math.hypot(h.x - s.cx, h.y - s.cy); this.lm = [(h.x + s.cx) / 2, (h.y + s.cy) / 2 + 1, clamp(d * 1.5, 15, 32) * W]; } else if (q?.dist) this.lm = [tx, ty, Math.max(17, q.dist) * W]; if (!this.lm || this.lk < 0.01) return [tx, ty, td];
    const k = this.lk; return [tx + (this.lm[0] - tx) * k, ty + (this.lm[1] - ty) * k, td + (this.lm[2] - td) * k];
  },
};
