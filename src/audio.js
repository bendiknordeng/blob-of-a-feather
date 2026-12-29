// All lyd syntetiseres. Ingen filer.
const ZONE_MUSIC = [
  { root: 98, sc: [0, 3, 5, 7, 10], tempo: 1.15, wave: 'triangle', pad: 0.5 },
  { root: 110, sc: [0, 2, 3, 7, 9], tempo: 0.86, wave: 'triangle', pad: 0.45 },
  { root: 123.5, sc: [0, 2, 5, 7, 9], tempo: 0.5, wave: 'sine', pad: 0.4 },
  { root: 92.5, sc: [0, 2, 3, 7, 10], tempo: 1.3, wave: 'sine', pad: 0.6 },
  { root: 130.8, sc: [0, 2, 4, 7, 9], tempo: 0.8, wave: 'triangle', pad: 0.5 },
  { root: 146.8, sc: [0, 2, 4, 7, 11], tempo: 0.7, wave: 'sine', pad: 0.7 },
  { root: 82.4, sc: [0, 3, 5, 6, 10], tempo: 1.0, wave: 'triangle', pad: 0.8 },
  { root: 130.8, sc: [0, 2, 4, 7, 9], tempo: 0.62, wave: 'triangle', pad: 0.45 },
  { root: 174.6, sc: [0, 2, 4, 6, 9], tempo: 0.44, wave: 'sine', pad: 0.4 },
  { root: 98, sc: [0, 2, 3, 7, 8], tempo: 1.2, wave: 'sine', pad: 0.8 },
  { root: 110, sc: [0, 2, 4, 7, 11], tempo: 1.5, wave: 'sine', pad: 0.75 },
  { root: 73.4, sc: [0, 2, 7, 9, 14], tempo: 1.9, wave: 'sine', pad: 1 },
];

export class Sound {
  constructor() { this.on = false; this.vol = 0.8; this.music = 0.7; this.zone = 0; this.hush = 0; this.next = 0; this.step = 0; }

  start() {
    if (this.on) { this.c.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.c = new AC()); this.on = true;
    this.master = c.createGain(); this.master.gain.value = this.vol;
    const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 5; this.master.connect(cmp).connect(c.destination);
    const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.4 * (i / len)); d[i] = lp * Math.pow(1 - i / len, 2.8); } }
    const rv = c.createConvolver(); rv.buffer = ir; this.rev = c.createGain(); this.rev.gain.value = 0.55; this.rev.connect(rv).connect(this.master);
    this.ui = c.createGain(); this.ui.gain.value = this.vol; this.ui.connect(cmp);
    this.fx = c.createGain(); this.fx.connect(this.master); const fs = c.createGain(); fs.gain.value = 0.22; this.fx.connect(fs).connect(this.rev);
    // Verdensrommet: ikke dempet, men uendelig. Alt du gjør, kommer tilbake lysere og svakere, to ganger på hver side
    this.ekko = c.createGain(); this.ekko.gain.value = 0; this.fx.connect(this.ekko); { const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 520; this.ekko.connect(hp); let inn = hp; for (const [T, side] of [[0.31, -0.75], [0.47, 0.75]]) { const d = c.createDelay(1), fb = c.createGain(), pan = c.createStereoPanner(); d.delayTime.value = T; fb.gain.value = 0.42; pan.pan.value = side; inn.connect(d); d.connect(fb).connect(d); d.connect(pan).connect(this.master); pan.connect(this.rev); } }
    this.glass = [[523.3, 0.07], [784.9, 0.051], [1174.7, 0.083]].map(([f, r]) => { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = f; g.gain.value = 0; l.frequency.value = r; lg.gain.value = 0; l.connect(lg).connect(g.gain); o.connect(g).connect(this.rev); o.start(); l.start(); return { g, lg }; });
    this.mus = c.createGain(); this.mus.gain.value = this.music * 0.5; this.mus.connect(this.master); this.mus.connect(this.rev);
    const nb = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // vedvarende lag
    this.wind = this.loop('bandpass', 420, 0.7); this.rain = this.drops(false); this.duk = this.drops(true); this.rattle = this.loop('bandpass', 900, 3);
    this.hum = c.createOscillator(); this.hum.type = 'sawtooth'; this.hum.frequency.value = 50; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 220; this.humG = c.createGain(); this.humG.gain.value = 0; this.hum.connect(hf).connect(this.humG).connect(this.fx); this.hum.start();
    this.creak = c.createOscillator(); this.creak.type = 'triangle'; this.creakG = c.createGain(); this.creakG.gain.value = 0; const cf = c.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 900; cf.Q.value = 2; this.creak.connect(cf).connect(this.creakG).connect(this.fx); this.creak.start();
    this.pads = [0, 1, 2].map((i) => { const o = c.createOscillator(); o.type = 'triangle'; o.detune.value = (i - 1) * 7; const g = c.createGain(); g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.connect(f).connect(g).connect(this.mus); o.start(); return { o, g }; });
    this.next = c.currentTime + 0.4;
  }

  // Regnet: mørkt, rolig brus uten toner og uten skarpe topper. duk = dempet tromming på paraplyen
  drops(duk) {
    const c = this.c, sr = c.sampleRate, len = Math.floor(sr * (duk ? 7.3 : 9.1)), fade = Math.floor(sr * 0.5), buf = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const D = buf.getChannelData(ch), T = new Float32Array(len + fade); let a = 0, b = 0, d = 0;
      if (duk) for (let i = 0; i < 260; i++) { // hvert slag er et lite, mykt dunk av støy
        const at = Math.floor(Math.random() * len), L = Math.floor(sr * (0.03 + 0.03 * Math.random())), g = 0.5 + 0.5 * Math.random(); for (let k = 0; k < L; k++) T[at + k] += g * Math.sin((k / L) * Math.PI) ** 2 * (Math.random() * 2 - 1); }
      else for (let i = 0; i < T.length; i++) { const w = Math.random() * 2 - 1; a += (w - a) * 0.02; b += (w - b) * 0.12; d += (w - d) * 0.35; T[i] = a * 1.6 + b * 0.5 + d * 0.12; } // rosa-aktig støy
      for (let i = 0; i < len; i++) { const k = i < fade ? i / fade : 1; D[i] = T[i] * Math.sqrt(k) + (i < fade ? T[len + i] * Math.sqrt(1 - k) : 0); }
    }
    const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = duk ? 480 : 1100; lp.Q.value = 0.4; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = duk ? 110 : 160; hp.Q.value = 0.4;
    const g = c.createGain(); g.gain.value = 0; s.connect(lp).connect(hp).connect(g).connect(this.fx); s.start(); return { g };
  }
  skjerm(on) { this.hiss(on ? 800 : 500, 0.12, 0.35, { q: 0.7 }); this.tone(on ? 150 : 240, 0.03, { g: 0.24, to: on ? 90 : 120, d: 0.09 }); this.tone(1900, on ? 0.07 : 0, { type: 'triangle', g: 0.05, to: 1500, d: 0.03 }); }

  loop(type, f, q) { const c = this.c, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(this.fx); s.start(); return { g, b }; }
  setVol(v) { this.vol = v; if (!this.on) return; this.ui.gain.setTargetAtTime(v, this.c.currentTime, 0.02); this.master.gain.setTargetAtTime(this.paus ? 0 : v, this.c.currentTime, 0.05); }
  // I pausen er verden stille, men menyen svarer
  pause(on) { this.paus = on; if (on) this.neon(true); this.setVol(this.vol); if (!on) this.c?.resume(); }
  klikk(l, d, o) { if (this.on) l.forEach((f, i) => this.tone(f, i * d, { type: 'triangle', g: 0.15, d: 0.13, at: 0.4, out: this.ui, ...o })); }
  brum(t = 0) { for (const q of [0, 0.06, 0.15]) this.tone(118, t + q, { type: 'sawtooth', g: 0.08, d: 0.035, out: this.ui }); this.tone(236, t + 0.19, { type: 'square', g: 0.018, d: 0.35, at: 0.3, out: this.ui }); }
  valg(k) { if (!this.on) return; const U = { lett: [330, 294, 247], hard: [196, 185, 131], paa: [440, 660], av: [440, 262] }[k]; if (k !== 'av') this.brum(); this.klikk(U, k === 'hard' ? 0.1 : 0.065, k === 'hard' ? { type: 'sawtooth', g: 0.075, d: 0.3 } : {}); }
  skyv(v) { const n = Math.round(v * 20); if (n !== this.hakk) { this.hakk = n; this.klikk([280 * 2 ** (v * 1.6)], 0, { d: 0.05, g: 0.18 }); } }
  streif() { if (this.on && this.c.state === 'running') this.klikk([1250], 0, { g: 0.03, d: 0.02 }); }
  trykk() { this.brum(); this.klikk([262, 392, 523, 784], 0.055, { g: 0.13, d: 0.3 }); }
  setMusic(v) { this.music = v; if (this.on) this.mus.gain.setTargetAtTime(v * 0.5, this.c.currentTime, 0.1); }

  tone(f, t, { type = 'sine', g = 0.2, to = f, d = 0.2, at = 0, a = 0.003, out = this.fx, curve = 'exp' } = {}) {
    if (!this.on) return; f *= this.k ?? 1; to *= this.k ?? 1; const c = this.c, n = c.currentTime + t, o = c.createOscillator(), v = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, n); if (to !== f) curve === 'exp' ? o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + d) : o.frequency.linearRampToValueAtTime(to, n + d);
    v.gain.setValueAtTime(0.0001, n); v.gain.exponentialRampToValueAtTime(g, n + a); v.gain.exponentialRampToValueAtTime(0.0001, n + d + at);
    o.connect(v).connect(out); o.start(n); o.stop(n + d + at + 0.02); return o;
  }
  hiss(f, d, g, { type = 'bandpass', q = 1, t = 0 } = {}) { if (!this.on) return; const c = this.c, n = c.currentTime + t, s = c.createBufferSource(); s.buffer = this.noise; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = c.createGain(); v.gain.setValueAtTime(g, n); v.gain.exponentialRampToValueAtTime(0.0001, n + d); s.connect(b).connect(v).connect(this.fx); s.start(n, Math.random()); s.stop(n + d + 0.02); }

  boing(e) { // hardere klem, lengre blopp
    this.tone(95 + 40 * e, 0, { g: 0.32, to: 330 + 260 * e, d: 0.1 + 0.1 * e }); this.tone(520, 0.05, { g: 0.05, to: 900 + 300 * e, d: 0.08 });
    if (!this.on) return; const c = this.c, n = c.currentTime, p = Math.min(1, e), f0 = e > 0 ? 150 : 210;
    const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), d = 0.25 + p * 0.55;
    o.type = 'triangle'; o.frequency.setValueAtTime(f0 * (1 + p), n); o.frequency.exponentialRampToValueAtTime(f0 * (2 + 1.6 * p), n + d);
    m.frequency.setValueAtTime(22 + 10 * p, n); m.frequency.exponentialRampToValueAtTime(9, n + d); mg.gain.setValueAtTime(90 * p + 12, n); mg.gain.exponentialRampToValueAtTime(4, n + d); m.connect(mg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.03 + 0.06 * p, n + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, n + d);
    o.connect(g).connect(this.fx); o.start(n); m.start(n); o.stop(n + d); m.stop(n + d); this.hiss(1800, 0.06, 0.12 * p);
  }
  grip(what) {
    const F = { messing: 1250, spiker: 1500, rusten: 760, tre: 330, rust: 620, stein: 420, kork: 220, ledning: 900, ballong: 500, reir: 200 }[what] || 500;
    this.tone(330, 0, { g: 0.22, to: 105, d: 0.09 }); this.tone(180, 0.05, { g: 0.1, to: 300, d: 0.07 }); // klask
    this.tone(F, 0, { type: 'triangle', g: 0.05, to: F * 0.93, d: 0.07, at: F > 700 ? 0.25 : 0.02 }); this.hiss(F * 2.2, 0.035, 0.22, { q: 2 }); if (what === 'ballong') this.tone(420, 0, { type: 'sawtooth', g: 0.03, to: 700, d: 0.14 });
  }
  // Hver nye høyde uten fall gir neste tone oppover
  climb(n) { const S = [0, 2, 4, 7, 9], k = Math.min(n, 19), f = 262 * 2 ** ((S[k % 5] + 12 * Math.floor(k / 5)) / 12); this.tone(f, 0, { type: 'triangle', g: 0.13, d: 0.12, at: 0.5, out: this.mus }); this.tone(f * 2, 0.03, { g: 0.05, d: 0.1, at: 0.4, out: this.mus }); }
  kick() { this.boing(0.9); this.hiss(900, 0.16, 0.3, { q: 0.7 }); }
  hit(mat, v) {
    const p = Math.min(1, v / 26), F = { blank: 210, is: 1700, messing: 640, rust: 180, tre: 130, stein: 90, kork: 80, gummi: 110, reir: 70 }[mat] || 120;
    this.tone(F, 0, { g: 0.09 + 0.32 * p, to: F * 0.55, d: 0.1 + 0.1 * p, at: mat === 'messing' || mat === 'is' ? 0.3 : 0 }); this.hiss(F * 5, 0.05 + 0.08 * p, 0.08 + 0.3 * p, { q: 0.8 });
  }
  rubber(v) { this.tone(120, 0, { type: 'sine', g: 0.4, to: 330 + v * 9, d: 0.22 }); this.tone(240, 0, { type: 'triangle', g: 0.1, to: 700, d: 0.16 }); }
  snap() { this.hiss(2600, 0.09, 0.5, { q: 0.6 }); this.tone(300, 0, { type: 'square', g: 0.09, to: 90, d: 0.12 }); }
  pop() { this.hiss(1400, 0.07, 0.8, { q: 0.4 }); this.tone(900, 0, { g: 0.25, to: 120, d: 0.08 }); }
  secret() { [0, 7, 3, 10, 14, 19, 22].forEach((s, i) => this.tone(330 * 2 ** (s / 12), i * 0.07, { type: 'triangle', g: 0.12, d: 0.35, at: 0.7, out: this.mus })); }
  squish(k) { this.tone(130, 0, { g: 0.4 + 0.25 * k, to: 42, d: 0.12 + 0.06 * k }); this.hiss(500, 0.1 + 0.05 * k, 0.3 + 0.35 * k, { q: 0.7 }); }
  // k: 0..1, hvor hardt spretten er
  bounce(k) { this.tone(62, 0, { g: 0.55, to: 38, d: 0.12 + 0.12 * k }); this.tone(95 + 30 * k, 0.015, { g: 0.42, to: 420 + k * 760, d: 0.2 + 0.22 * k }); this.tone(190, 0.03, { type: 'triangle', g: 0.12, to: 640 + k * 900, d: 0.18 + 0.16 * k }); this.hiss(700 + 900 * k, 0.12 + 0.3 * k, 0.25 + 0.5 * k, { q: 0.6, t: 0.03 }); }
  perfect() { [0, 7, 12, 16, 19].forEach((s, i) => this.tone(659 * 2 ** (s / 12), i * 0.035, { type: 'triangle', g: 0.13, d: 0.3, at: 0.6 })); }
  // Slyngen: kastet, grepet, strekket som slipper, og smellet når du skytes gjennom
  kast(l) { this.hiss(700, 0.1 + l * 0.02, 0.3, { q: 1.1 }); this.tone(210, 0, { g: 0.2, to: 620 + l * 60, d: 0.08 + l * 0.02 }); }
  fest() { this.tone(260, 0, { g: 0.32, to: 90, d: 0.08 }); this.hiss(1100, 0.06, 0.4, { q: 0.8 }); this.tone(330, 0.03, { type: 'triangle', g: 0.13, to: 300, d: 0.08, at: 0.3 }); }
  // Taket ryker snart: et drypp som stiger mot slutten
  tikk(k) { this.tone(620 + 520 * k, 0, { g: 0.1 + 0.08 * k, to: 1100 + 700 * k, d: 0.05 }); }
  slipp(c) { this.hiss(1500 + 900 * c, 0.09, 0.25 + 0.2 * c, { q: 1.5 }); this.tone(180, 0, { type: 'triangle', g: 0.16, to: 520 + 400 * c, d: 0.08 }); }
  slynge(k) { const f = 150 + 90 * k; this.tone(f, 0, { type: 'triangle', g: 0.34, to: f * 0.985, d: 0.16, at: 0.5 }); this.tone(f * 2.01, 0, { type: 'sawtooth', g: 0.05, to: f * 1.98, d: 0.1, at: 0.25 }); this.tone(240, 0.02, { g: 0.34, to: 760 + 700 * k, d: 0.24 }); this.hiss(1400, 0.22, 0.22 + 0.25 * k, { q: 0.6 }); }
  // Dele seg, rope halvparten hjem, bli hel igjen
  del() { this.tone(420, 0, { g: 0.24, to: 150, d: 0.12 }); this.hiss(900, 0.07, 0.25, { q: 0.8 }); this.tone(260, 0.09, { g: 0.13, to: 210, d: 0.09 }); }
  kall() { this.tone(300, 0, { type: 'triangle', g: 0.14, to: 820, d: 0.16 }); this.hiss(1200, 0.18, 0.16, { q: 1 }); }
  hel() { this.tone(140, 0, { g: 0.42, to: 520, d: 0.16 }); this.hiss(700, 0.12, 0.35, { q: 0.7 }); this.tone(70, 0.05, { g: 0.4, to: 48, d: 0.16 }); [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.06 + i * 0.045, { type: 'triangle', g: 0.1, d: 0.16, at: 0.4 })); }
  klikk() { this.tone(700, 0, { g: 0.26, to: 1500, d: 0.05 }); this.hiss(1800, 0.05, 0.35, { q: 0.8 }); this.tone(880, 0.07, { type: 'triangle', g: 0.1, to: 1180, d: 0.09 }); }
  // Et lite pip som gir opp
  nei(k) { this.tone(740, 0, { type: 'triangle', g: 0.2 * k, to: 980, d: 0.07 }); this.tone(620, 0.1, { type: 'triangle', g: 0.2 * k, to: 250, d: 0.2 }); this.hiss(1000, 0.14, 0.12 * k, { q: 1.2, t: 0.1 }); }
  tomt() { this.hiss(700, 0.07, 0.12, { q: 1 }); this.tone(190, 0, { g: 0.08, to: 130, d: 0.07 }); }
  knapp(on) { this.tone(on ? 180 : 260, 0, { g: 0.25, to: on ? 120 : 190, d: 0.06 }); for (const [i, f] of (on ? [392, 587] : [440, 330]).entries()) this.tone(f, 0.06 + i * 0.08, { type: 'triangle', g: 0.09, d: 0.07, at: 0.3 }); }
  stans(k) { this.tone(58, 0, { g: 0.5 * k, to: 34, d: 0.2 }); this.hiss(300, 0.12, 0.4 * k, { q: 0.6 }); this.tone(520, 0.005, { type: 'square', g: 0.05 * k, to: 180, d: 0.09 }); this.hiss(4200, 0.35, 0.09 * k, { q: 0.5, t: 0.42 }); }
  laast() { for (const t of [0, 0.09]) { this.tone(900, t, { type: 'square', g: 0.05, to: 640, d: 0.03 }); this.hiss(2300, 0.04, 0.25, { q: 1.4, t }); } }
  aapnet() { this.hiss(2000, 0.05, 0.25, { q: 1.4 }); [523, 784, 1047].forEach((f, i) => this.tone(f, 0.08 + i * 0.08, { type: 'triangle', g: 0.09, d: 0.25, at: 0.4, out: this.mus })); }
  luke() { this.hiss(420, 0.35, 0.3, { q: 0.8 }); this.tone(90, 0.05, { g: 0.3, to: 62, d: 0.25 }); }
  // Sol er lys, måne er mørk
  takt(n, g) { this.tone(n ? 196 : 294, 0, { type: 'triangle', g: 0.12 * g, d: 0.07, at: 0.3 }); this.tone(n ? 392 : 587, 0, { g: 0.05 * g, d: 0.05, at: 0.25 }); this.hiss(1500, 0.05, 0.12 * g, { q: 1.5 }); }
  seil() { this.hiss(520, 0.28, 0.4, { q: 0.6 }); this.tone(130, 0, { g: 0.16, to: 190, d: 0.12 }); }
  portal(k) { this.tone(180, 0, { g: 0.28, to: 900 + 500 * k, d: 0.16 }); this.tone(1100 + 400 * k, 0.12, { g: 0.2, to: 170, d: 0.26 }); this.hiss(800, 0.35, 0.25 + 0.25 * k, { q: 0.7 }); this.tone(330, 0.1, { type: 'triangle', g: 0.1, d: 0.2, at: 0.6 }); }
  port() { this.tone(70, 0.12, { g: 0.45, to: 44, d: 0.22 }); this.hiss(500, 0.3, 0.25, { q: 0.7 }); this.tone(320, 0.14, { type: 'triangle', g: 0.09, to: 250, d: 0.1, at: 0.2 }); }
  redd(k) { this.tone(52, 0, { g: 0.7, to: 32, d: 0.35 }); this.tone(110, 0.03, { g: 0.45, to: 700 + 700 * k, d: 0.5 + 0.3 * k }); this.tone(220, 0.05, { type: 'triangle', g: 0.14, to: 1300 + 900 * k, d: 0.55 + 0.3 * k }); this.hiss(700, 0.5 + 0.4 * k, 0.4, { q: 0.5 }); }
  slam(k) { this.tone(80, 0, { g: 0.6 * k + 0.15, to: 34, d: 0.25 }); this.hiss(420, 0.16, 0.4 + 0.5 * k, { q: 0.5 }); this.tone(420, 0.01, { g: 0.2, to: 90, d: 0.13 }); this.hiss(1800, 0.07, 0.25, { q: 0.8, t: 0.04 }); }
  cuckoo() { this.tone(784, 0, { g: 0.16, d: 0.2, a: 0.02 }); this.tone(622, 0.28, { g: 0.16, d: 0.3, a: 0.02 }); }
  zap() { for (let i = 0; i < 5; i++) this.tone(180 + Math.random() * 900, i * 0.03, { type: 'square', g: 0.05, to: 90, d: 0.05 }); }
  gun() { this.tone(75, 0, { type: 'sawtooth', g: 0.25, to: 190, d: 0.2 }); this.hiss(300, 0.25, 0.35, { q: 0.7 }); }
  tick(g) { this.tone(2100, 0, { type: 'square', g: 0.05 * g, d: 0.018 }); this.tone(520, 0, { g: 0.12 * g, to: 420, d: 0.05 }); }
  dun() { [0, 4, 7, 11, 14, 19].forEach((s, i) => this.tone(523 * 2 ** (s / 12), i * 0.075, { type: 'sine', g: 0.11, d: 0.5, at: 0.5, out: this.mus })); }
  // Over skyene
  torden(k) { this.hiss(3200, 0.09, 0.5 * k, { q: 0.4 }); this.hiss(160, 1.9, 0.75 * k, { type: 'lowpass', q: 0.5, t: 0.03 }); this.hiss(90, 2.8, 0.6 * k, { type: 'lowpass', q: 0.6, t: 0.35 }); this.tone(1800, 0, { type: 'sawtooth', g: 0.07 * k, to: 90, d: 0.12 }); }
  honk() { for (const [t, f] of [[0, 330], [0.13, 392]]) { this.tone(f, t, { type: 'sawtooth', g: 0.075, to: f * 0.86, d: 0.09 }); this.tone(f * 2.02, t, { type: 'triangle', g: 0.05, to: f * 1.7, d: 0.08 }); } }
  boble() { for (let i = 0; i < 4; i++) this.tone(300 + i * 130, i * 0.045, { g: 0.12, to: 520 + i * 190, d: 0.07 }); }
  blopp(selv) { this.tone(selv ? 420 : 900, 0, { g: 0.26, to: selv ? 1300 : 180, d: 0.06 }); this.hiss(2600, 0.05, 0.22, { q: 0.6 }); }
  stjerne(n) { for (const [i, s] of [0, 7, 12].entries()) this.tone(523 * 2 ** ((s + [0, 0, 2, 4, 7][Math.min(4, n)]) / 12), i * 0.05, { g: 0.1, d: 0.3, at: 0.7, out: this.mus }); }
  bilde() { [0, 4, 7, 11, 14, 19].forEach((s, i) => this.tone(261.6 * 2 ** (s / 12), i * 0.07, { type: 'triangle', g: 0.13, d: 0.5, at: 0.8, out: this.mus })); }
  slukket() { [7, 4, 0].forEach((s, i) => this.tone(392 * 2 ** (s / 12), i * 0.09, { g: 0.08, d: 0.2, at: 0.4, out: this.mus })); }
  snu(opp) { this.tone(opp ? 110 : 330, 0, { type: 'triangle', g: 0.24, to: opp ? 440 : 82, d: 0.4 }); this.hiss(opp ? 900 : 400, 0.5, 0.2, { q: 0.5 }); }
  mutter(k) { for (const [t, f] of [[0, 2900], [0.09, 3400], [0.15, 3100]]) this.tone(f, t, { type: 'triangle', g: 0.08 * k, to: f * 0.97, d: 0.05 }); }
// Hvert område har sin egen lyd idet det viser seg
  omraade(i) {
    const m = this.mus, T = (f, t, o) => this.tone(f, t, { out: m, ...o }), N = (l, d, t0, o) => l.forEach((s, n) => T(196 * 2 ** (s / 12), t0 + n * d, { type: 'triangle', g: 0.12, d: 0.4, at: 0.8, ...o }));
    [
      () => { for (const [t, f] of [[0, 410], [0.16, 300], [0.25, 540], [0.5, 220]]) { this.tone(f, t, { type: 'square', g: 0.05, to: f * 0.8, d: 0.09, at: 0.25 }); this.hiss(f * 5, 0.08, 0.3, { q: 1.6, t }); } this.tone(90, 0.62, { g: 0.3, to: 300, d: 0.45 }); N([0, 7, 12], 0.12, 0.8); }, // skrap som ramler, og en fjær som spretter
      () => { for (const t of [0, 0.42, 0.63]) { this.tone(1480, t, { type: 'triangle', g: 0.16, to: 1440, d: 0.5, at: 0.3 }); this.tone(2210, t, { g: 0.07, d: 0.35 }); this.hiss(3600, 0.05, 0.35, { q: 0.8, t }); } this.stans(0.9); this.tone(55, 0.9, { type: 'sawtooth', g: 0.12, to: 110, d: 1.0 }); N([0, 3, 7], 0.14, 1.0, { type: 'square', g: 0.04 }); }, // hammer mot ambolt
      () => { for (let n = 0; n < 9; n++) this.tone(n % 2 ? 1700 : 2100, n * 0.17, { type: 'square', g: 0.06, d: 0.02 }); for (const t of [0.35, 1.35]) for (const [f, g] of [[196, 0.2], [392, 0.1], [523, 0.07], [784, 0.05]]) T(f, t, { g, d: 1.8, at: 0.6 }); }, // tikk, og klokka slår
      () => { this.hiss(420, 2.2, 0.35, { q: 0.5 }); for (const [t, f] of [[0.2, 620], [0.55, 560]]) { this.tone(f, t, { type: 'triangle', g: 0.09, to: f * 1.5, d: 0.16 }); this.tone(f * 1.5, t + 0.16, { type: 'triangle', g: 0.09, to: f * 0.8, d: 0.3 }); } N([0, 5, 9, 12], 0.16, 0.9, { g: 0.08 }); }, // vind i pipene, og en katt et sted
      () => { this.tone(100, 0, { type: 'sawtooth', g: 0.09, d: 1.6, a: 0.2 }); this.tone(200, 0, { type: 'square', g: 0.025, d: 1.6, a: 0.2 }); [0, 7, 12, 16, 19, 24].forEach((s, n) => { const f = 147 * 2 ** (s / 12); T(f, 0.25 + n * 0.09, { type: 'sawtooth', g: 0.07, to: f * 0.995, d: 1.1 }); }); }, // trafoen summer, og noen drar over strengene
      () => { this.hiss(900, 2.4, 0.16, { q: 0.4 }); N([0, 4, 7, 11, 14], 0.18, 0.1, { type: 'sine', d: 1.4, at: 0.8 }); for (const t of [0.9, 1.15, 1.7]) this.tone(2400, t, { g: 0.05, to: 3300, d: 0.09 }); }, // over skyene
      () => { this.torden(1); N([0, 1, 6], 0.3, 0.7, { type: 'sawtooth', g: 0.05, d: 1.2 }); },
      () => { this.honk(); setTimeout(() => this.honk(), 420); setTimeout(() => this.honk(), 700); this.hiss(700, 1.8, 0.2, { q: 0.6 }); N([0, 7, 9, 12], 0.15, 0.9); },
      () => { for (let n = 0; n < 11; n++) this.tone(260 + n * 90, n * 0.09, { g: 0.12, to: 420 + n * 150, d: 0.08 }); this.blopp(); N([0, 4, 9, 12], 0.12, 1.0, { type: 'sine' }); },
      () => { [24, 19, 16, 12, 7, 4, 0].forEach((s, n) => T(262 * 2 ** (s / 12), n * 0.16, { g: 0.09, d: 1.7, at: 0.8, a: 0.05 })); [0, 4, 7].forEach((s, n) => T(262 * 2 ** (s / 12), 1.2 + n * 0.05, { g: 0.07, d: 1.5, a: 0.4 })); this.hiss(5200, 2.2, 0.05, { q: 3 }); }, // lyset faller, og snur
      () => { [0, 7, 14, 12, 19, 24].forEach((s, n) => { T(523 * 2 ** (s / 12), n * 0.22, { g: 0.1, d: 0.9, at: 0.7 }); T(1046 * 2 ** (s / 12), n * 0.22 + 0.02, { g: 0.03, d: 0.5 }); }); }, // én stjerne om gangen
      () => { this.tone(46, 0, { g: 0.4, to: 92, d: 2.2, a: 0.3 }); for (const t of [0.3, 0.6, 0.9, 1.5]) this.tone(1240, t, { g: 0.06, d: 0.12 }); N([0, 7, 14, 21], 0.3, 0.5, { type: 'sine', d: 1.8, at: 0.8 }); }, // dypt nede, og et pip fra en satellitt
    ][i]?.();
  }
  // Magneten slipper ikke: stål som strammer seg, og smeller tilbake
  knirk() { this.tone(210, 0, { type: 'sawtooth', g: 0.05, to: 330, d: 0.22 }); this.tone(160, 0.2, { type: 'sawtooth', g: 0.06, to: 270, d: 0.2 }); }
  brast() { for (const [t, f] of [[0, 900], [0.05, 1500], [0.11, 700], [0.2, 1100]]) this.hiss(f, 0.08, 0.5, { q: 0.8, t }); this.tone(150, 0, { type: 'square', g: 0.12, to: 50, d: 0.16 }); }
  fast() { this.tone(62, 0, { type: 'sawtooth', g: 0.2, to: 88, d: 0.12 }); this.tone(1240, 0.1, { type: 'triangle', g: 0.1, to: 1180, d: 0.22 }); this.hiss(2100, 0.07, 0.3, { q: 1.4, t: 0.1 }); }
  // Et neonrør som tennes
  neon() { if (this.on) { this.brum(0.25); this.klikk([330, 247], 0.09, { g: 0.1 }); } }
  // Strømmen løper langs kabelen, og er framme
  puls(T) { this.tone(180, 0, { type: 'sawtooth', g: 0.05, to: 720, d: T }); for (let i = 0; i < T * 14; i++) this.tone(700 + i * 45, i / 14, { type: 'square', g: 0.02, d: 0.02 }); }
  framme() { this.tone(110, 0, { g: 0.4, to: 55, d: 0.25 }); [0, 7, 12].forEach((s, i) => this.tone(392 * 2 ** (s / 12), 0.04 + i * 0.06, { type: 'triangle', g: 0.12, d: 0.3, at: 0.5 })); this.hiss(1600, 0.15, 0.3, { q: 0.7 }); }
  // Opplæringen: 0 en ny tast, 1 du fikk det til
  laer(k) { (k ? [0, 4, 7, 12] : [0, 7]).forEach((s, i) => this.tone(523 * 2 ** (s / 12), i * 0.06, { type: 'triangle', g: k ? 0.13 : 0.08, d: 0.2, at: 0.4 })); }
  // I knas: et vått klask, biter som plopper hjem i stigende toner, og et sug idet du er hel
  knus(k) { this.hiss(260, 0.4 + 0.3 * k, 0.8, { type: 'lowpass', q: 0.8 }); this.hiss(1100, 0.16, 0.3, { q: 0.7 }); this.tone(190, 0, { type: 'triangle', g: 0.3, to: 46, d: 0.3 }); [0.14, 0.24, 0.37, 0.52].forEach((t, i) => this.tone(520 - i * 70, t, { g: 0.07, to: 300 - i * 40, d: 0.05 })); [0.5, 0.72, 0.94].forEach((t, i) => this.tone(1450 + i * 190, t, { g: 0.03, d: 0.12, at: 0.2 })); }
  bit(i) { this.tone(240 * 2 ** (i / 12), 0, { g: 0.15, to: 520 * 2 ** (i / 12), d: 0.05 }); }
  samlet() { this.tone(180, 0, { type: 'triangle', g: 0.24, to: 640, d: 0.13 }); this.tone(660, 0.12, { g: 0.1, to: 880, d: 0.09 }); this.hiss(700, 0.12, 0.18, { q: 0.8 }); }
  // Oppladningen: et klikk for hver tredel, og en klang når det ikke går mer inn
  trinn(n) { const f = [330, 440, 660][n]; this.tone(f, 0, { type: 'triangle', g: 0.13, to: f * 1.5, d: 0.07 }); if (n === 2) { this.tone(990, 0.04, { g: 0.12, d: 0.35, at: 0.3 }); this.tone(1485, 0.07, { g: 0.06, d: 0.4, at: 0.3 }); this.hiss(3200, 0.12, 0.12, { q: 1 }); } }
  snork(inn) { this.hiss(inn ? 190 : 420, inn ? 0.9 : 0.7, inn ? 0.13 : 0.06, { type: 'lowpass', q: 1.2 }); if (inn) for (let i = 0; i < 9; i++) this.tone(62 + i * 1.5, i * 0.075, { type: 'sawtooth', g: 0.022, d: 0.04 }); }
  // Breiflabben
  slukk(k) { this.tone(1900, 0, { type: 'square', g: 0.05 * k, to: 240, d: 0.06 }); this.hiss(4200, 0.05, 0.16 * k, { q: 1.5 }); }
  rykk() { this.tone(95, 0, { type: 'triangle', g: 0.4, to: 140, d: 0.18 }); this.hiss(900, 0.1, 0.25, { q: 1 }); }
  oye(i) { this.tone(55 + i * 8, 0, { type: 'triangle', g: 0.4, to: 48, d: 0.9, at: 0.5 }); this.hiss(240, 0.25, 0.4, { type: 'lowpass', q: 1 }); }
  brol() { this.tone(70, 0, { type: 'sawtooth', g: 0.3, to: 150, d: 0.6, at: 0.3 }); this.tone(73, 0, { type: 'sawtooth', g: 0.24, to: 118, d: 0.62, at: 0.3 }); this.hiss(500, 0.7, 0.7, { type: 'lowpass', q: 0.6 }); }
  smekk() { this.tone(110, 0, { type: 'triangle', g: 0.6, to: 34, d: 0.3 }); this.hiss(2400, 0.06, 0.6, { q: 0.5 }); this.hiss(140, 0.7, 0.9, { type: 'lowpass', q: 0.8 }); }
  mage() { for (let i = 0; i < 5; i++) { const f = 70 + Math.random() * 90; this.tone(f, i * 0.09 + Math.random() * 0.05, { g: 0.2, to: f * (1.3 + Math.random()), d: 0.09 }); } }
  spytt() { this.tone(80, 0, { type: 'sawtooth', g: 0.22, to: 420, d: 0.16 }); this.hiss(800, 0.35, 0.6, { q: 0.4 }); this.tone(300, 0.1, { g: 0.2, to: 90, d: 0.25 }); }
  klunk() { this.tone(150, 0, { type: 'triangle', g: 0.4, to: 60, d: 0.12 }); this.hiss(500, 0.25, 0.5, { q: 0.6 }); }
  bird() { const n = 2 + Math.floor(Math.random() * 4), f = 2600 + Math.random() * 1400; for (let i = 0; i < n; i++) this.tone(f, i * 0.11, { g: 0.03, to: f * (Math.random() < 0.5 ? 1.35 : 0.75), d: 0.07 }); }
  fjernfugl() { const f = 1500 + Math.random() * 500; for (let i = 0; i < 2; i++) this.tone(f * (i ? 0.84 : 1), i * 0.24, { g: 0.009, a: 0.04, to: f * (i ? 0.8 : 1.06), d: 0.16, at: 0.1 }); } // langt borte, to myke toner
  blip(i) { this.tone(190 + ((i * 37) % 5) * 16, 0, { type: 'triangle', g: 0.028, d: 0.035 }); }
  best() { this.tone(660, 0, { g: 0.05, d: 0.3, at: 0.2, out: this.mus }); this.tone(990, 0.1, { g: 0.04, d: 0.4, at: 0.3, out: this.mus }); }
  finale() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(146.8 * 2 ** (s / 12), i * 0.16, { type: 'triangle', g: 0.12, d: 2.2, at: 1.8, out: this.mus })); }

  update(s) {
    if (!this.on) return; const c = this.c, n = c.currentTime, set = (g, v, k = 0.06) => g.setTargetAtTime(v, n, k);
    set(this.wind.g.gain, Math.min(0.5, (s.speed / 34) ** 2 * 0.6) + s.wind * 0.085 + 0.012); set(this.wind.b.frequency, 260 + s.speed * 26 + s.wind * 60);
    set(this.rain.g.gain, s.rain * 0.09, 1.2); set(this.duk.g.gain, s.rain * s.skjerm * 0.12, 0.3); set(this.humG.gain, s.magnet * 0.14, 0.04); set(this.rattle.g.gain, s.pipe ? 0.5 : 0, 0.03); if (s.pipe) set(this.rattle.b.frequency, 500 + Math.random() * 1300, 0.01);
    const cr = s.held ? Math.min(1, s.rate / 6) * Math.min(1, s.stress * 1.5) : 0; set(this.creakG.gain, cr * 0.09, 0.02); set(this.creak.frequency, 160 + s.stress * 420 + Math.random() * 40, 0.02);
    const R = s.rom || 0; set(this.ekko.gain, 0.5 * R, 1); this.glass.forEach((q, i) => { const a = 0.012 * R * [1, 0.7, 0.4][i]; set(q.g.gain, a, 2); set(q.lg.gain, a, 2); }); // klangen av ingenting
    if (R > 0.3 && Math.random() < s.dt * 0.35 * R) { const f = 1046 * 2 ** ([0, 2, 7, 9, 14][Math.floor(Math.random() * 5)] / 12); this.tone(f, 0, { g: 0.022 * R, a: 0.02, d: 0.5, at: 0.6 }); this.tone(f * 2.76, 0.01, { g: 0.006 * R, d: 0.3 }); }
    // musikk
    this.hush = Math.max(0, this.hush - s.dt); const Z = ZONE_MUSIC[s.feather ? 5 : s.zone], q = this.hush > 0 ? 0 : 1;
    this.pads.forEach((p, i) => { set(p.o.frequency, Z.root * [0.5, 0.75, 1][i], 1.2); set(p.g.gain, 0.055 * Z.pad * q, q ? 2.5 : 0.25); });
    while (this.next < n + 0.12) {
      const st = this.step++, dt = Z.tempo * (st % 4 === 3 ? 1.5 : 1) * 0.5;
      if (q && (st % 8 === 0 || Math.sin(st * 12.9898 + s.zone) * 0.5 + 0.5 < (s.feather ? 0.75 : 0.42))) {
        const r = Math.abs(Math.sin(st * 78.233 + (st >> 4) * 3.1)), k = Math.floor(r * 10), f = Z.root * 2 ** ((Z.sc[k % 5] + 12 * (1 + Math.floor(k / 5))) / 12);
        this.tone(f, this.next - n, { type: Z.wave, g: 0.13, d: 0.09, at: 1.3, out: this.mus }); this.tone(f * 3.01, this.next - n, { g: 0.022, d: 0.05, at: 0.25, out: this.mus });
      }
      this.next += dt;
    }
  }
}
