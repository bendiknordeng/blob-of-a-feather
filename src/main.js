import { Sim, P } from './sim.js';
import { Y } from './hoyde.js';
import { buildLevel, ZONES, TOPP, SNARVEIER } from './level.js';
import { buildScene, C } from './scene.js';
import { Renderer } from './renderer.js';
import { Klump } from './klump.js';
import { Sound } from './audio.js';
import { Narrator } from './narrator.js';
import { envAt } from './env.js';
import { Geo, mat, hex, mix } from './geo.js';
import { tegnFugl } from './fugl.js';
import { film, blikk } from './film.js';
import { oppe } from './oppe.js';
import { fisk } from './fisk.js';
import { snor } from './snor.js';
import { klipp } from './klipp.js';
import { laer } from './laer.js';

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), glatt = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const KEY = 'fjaer.v4';
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* privat vindu */ } } };
const tid = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
const klokke = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}.${Math.floor((s % 1) * 10)}`;
const meter = (y) => Math.max(0, Math.round(y));

class Game {
  constructor(r, level, scene) {
    this.r = r; this.level = level; this.scene = scene;
    this.sim = new Sim(level); this.klump = new Klump(); this.rings = []; this.snd = new Sound(); this.nar = new Narrator($('stemme'), this.snd);
    this.keys = new Set(); this.touch = {}; this.tap = false; this.streak = 0; this.topGrip = 0;
    this.cam = { x: -2, y: 5.2, dist: 23, ox: 0, oy: 0.6, roll: 0 };
    this.shake = 0; this.slow = 0; this.acc = 0; this.time = 0; this.dawn = 0; this.blink = 2; this.flash = 0; this.playing = false; this.mode = 'tittel'; this.zoneI = 0; this.titleK = 1; this.z = 0;
    this.opt = { vol: 0.8, music: 0.7, voice: true, shake: true, easy: false, timer: false, tut: true }; this.pan = { x: 0, y: 0 }; this.bob = null; this.hold = 0;
    this.stats = this.fresh();
    this.empty = new Geo();
    this.spin = {}; this.turn = {}; this.birds = level.pegs.filter((p) => p.kind === 'ledning').map((p, i) => ({ peg: p, x: p.x, y: p.y + 0.12, st: 'sitt', t: i, dir: i % 2 ? -1 : 1, ph: i * 1.7 }));
    this.load();
    this.last = performance.now(); this.slowT = 0;
  }

  fresh() { return { time: 0, falls: 0, fallen: 0, worst: 0, best: 0, jumps: 0, easy: this.opt.easy, split: {}, check: null }; }

  load() {
    const s = store.get();
    if (s.opt) Object.assign(this.opt, s.opt, s.v === 6 ? {} : { easy: false }); this.sim.easy = this.opt.easy;
    this.wins = s.wins || 0; this.record = s.record || {}; this.klump.gold = this.wins > 0; if (this.wins && !this.opt.tutValgt) this.opt.tut = false; // har du rundet spillet, kan du det. Den kan slås på igjen
    if (s.sim && s.v === 6) { try { this.sim.load(s.sim); Object.assign(this.stats, s.stats); this.sim.rekord = Math.max(this.sim.rekord, this.stats.best || 0); this.nar.seen = new Set(s.seen); if (s.sim.done) this.sim.done = true; } catch { this.sim.reset(this.level.start.x, this.level.start.y); } }
    this.restY = this.sim.cy; this.applyOpt(); this.lagSnor();
  }
  save() { if (this.sim.feather || this.sim.slukt) return; store.set({ v: 6, sim: this.sim.save(), stats: this.stats, seen: [...this.nar.seen], opt: this.opt, wins: this.wins, record: this.record }); }
  applyOpt() { this.stum = false; $('ur').hidden = !this.opt.timer; this.snd.setVol(this.opt.vol); this.snd.setMusic(this.opt.music); this.nar.on = this.opt.voice; }

  restart() {
    this.sim.got.clear(); this.sim.found.clear(); this.sim.rekord = 0; this.sim.reset(this.level.start.x, this.level.start.y); this.stats = this.fresh(); this.dawn = 0; this.z = 0; this.landedCam = false; this.restY = 0; this.zoneI = 0;
    for (const p of this.sim.pegState) Object.assign(p, { x: 0, y: 0, vx: 0, vy: 0, timer: 0, gone: 0 });
    this.klump.bare = this.klump.asleep = false; this.cut = this.gift = this.gap = this.laer = this.nytt = null; this.pust = undefined; this.visLaer(); $('kort').className = ''; $('svelg').className = ''; this.klump.reset(); for (const g of this.sim.gates) g.k = undefined; this.landT = 0; this.mutter = null; this.calm(); this.streak = 0; this.topGrip = 0; const keep = [...this.nar.seen].filter((k) => this.wins && k !== 'start' && !/^(l:|navn|k.$)/.test(k)); this.nar.seen = new Set(keep); this.save();
  }

  // --- Styring -------------------------------------------------------------------------
  // Tastatur, spillkontroll og berøring ender alle som x, y og hopp
  read() {
    const k = this.keys, has = (...c) => c.some((q) => k.has(q)), i = this.sim.input, free = this.mode === 'spill' || (this.mode === 'reir' && this.gift?.t > this.gift?.klar) || this.mode === 'fjaer';
    let x = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'), y = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), j = has('Space');
    const g = navigator.getGamepads?.()[0];
    if (g) {
      const a = (n) => !!g.buttons[n]?.pressed, ax = g.axes[0] + a(15) - a(14), ay = -g.axes[1] + a(12) - a(13);
      if (Math.abs(ax) > 0.3) x = clamp(ax * 1.3, -1, 1); if (Math.abs(ay) > 0.45) y = Math.sign(ay); if (a(0)) j = true;
      if (a(0) && !this.padB && this.mode === 'tittel') this.begin(); this.padB = a(0);
    }
    if (this.touch.move) { const d = this.touch.move; if (Math.abs(d.dx) > 12) x = Math.sign(d.dx); if (Math.abs(d.dy) > 30) y = -Math.sign(d.dy); }
    if (this.touch.jump) j = true;
    this.ra = { x, y, j: j || this.tap, e: has('KeyE', 'ShiftLeft', 'ShiftRight') || !!this.touch.del, q: has('KeyQ') };
    this.look = this.mode === 'spill' && !!this.sim.grip && (has('KeyQ') || !!g?.buttons[4]?.pressed); if (this.look) { this.pan.vx = x; this.pan.vy = y; x = y = 0; j = false; }
    this.moved = !!(x || y || j); i.x = free ? x : 0; i.y = free ? y : 0; i.jump = free && (j || this.tap); i.del = free && (has('KeyE', 'ShiftLeft', 'ShiftRight') || !!this.touch.del || this.tapE || !!(g && (g.buttons[2]?.pressed || g.buttons[1]?.pressed))); if (i.del || i.y > 0) this.moved = true;
  }
  calm() { this.keys.clear(); this.tap = this.tapE = false; this.touch = {}; }

  begin() {
    if (this.mode !== 'tittel' && this.mode !== 'pause') return;
    if (this.opt.tut && this.stats.best < 8) this.glemLaer(); const first = this.mode === 'tittel'; this.mode = 'spill'; this.playing = true; this.snd.start(); this.applyOpt(); document.body.dataset.mode = 'spill';
    if (first && this.stats.time < 1) this.intro();
  }
  pause() { if (this.mode !== 'spill' && this.mode !== 'reir') return; this.back = this.mode; this.mode = 'pause'; this.playing = false; this.calm(); document.body.dataset.mode = 'pause'; $('pausestat').innerHTML = [[`${meter(this.sim.cy)} m`, 'up'], [`${meter(this.stats.best)} m`, 'highest'], [klokke(this.stats.time).slice(0, -2), 'climbing'], [this.stats.falls, this.stats.falls === 1 ? 'fall' : 'falls'], [`${this.sim.got.size}/${this.level.dun.length}`, 'feathers']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join(''); this.kart(); this.save(); this.snd.pause(true); $('fortsett').focus(); }

  // --- Historien ---------------------------------------------------------------------------
  // Åpningen: flokken drar, den minste mister fjærene, og én av dem faller hele veien ned til deg
  // --- Hendelser fra fysikken ----------------------------------------------------------
  burst(n, x, y, o) { for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + (Math.random() - 0.5) * (o.sp ?? 2) : Math.random() * 6.283, v = o.v * (0.3 + Math.random() * 0.9); this.r.emit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (Math.random() - 0.3) * v * 0.4, life: o.life * (0.5 + Math.random() * 0.7), c: o.c, s: o.s * (0.6 + Math.random() * 0.8), t: o.t }); } }

  events() {
    const s = this.sim, spark = [4, 2.0, 0.6], ev = s.events.splice(0);
    let hits = 0;
    for (const e of ev) {
      this.laerHendelse(e);
      if (e.k === 'slukt') { this.startGap(); break; }
      if (this.oppeEvent(e)) continue;
      this.snd.k = s.half && ['grip', 'sprett', 'klask', 'gummi', 'treff'].includes(e.k) ? 1.55 : 1; // halve deg piper
      if (e.k === 'grip') {
        this.snd.grip(e.what); if (e.what === 'gaas') this.snd.honk(); if (this.klump.hit(e.v, s.n[0], s.n[1]), this.lift = null, e.y > this.topGrip + 0.7) { this.topGrip = e.y; if (this.playing) this.snd.climb(this.streak++); } const metal = ['messing', 'rust', 'spiker', 'rusten'].includes(e.what);
        this.burst(metal ? 7 : 4, e.x, e.y, metal ? { v: 3, life: 0.35, c: spark, s: 0.018, t: 3 } : { v: 1, life: 0.5, c: [0.5, 0.4, 0.3], s: 0.09, t: 4 });
        if (e.v > 15) { this.slow = 0.07; this.shake = Math.max(this.shake, 0.12); }
      } else if (e.k === 'sprett') { this.slapp(e); this.snd.boing(e.ext); this.stats.jumps++; this.klump.strand(e.x, e.y, s.n[0], s.n[1], e.ext); this.klump.splat(e.x - s.n[0] * 0.26, e.y - s.n[1] * 0.26, s.n[0], s.n[1], 0.12 + 0.1 * e.ext, 30); this.klump.trail = Math.max(0, e.ext - 0.4); if (e.ext > 0.6) this.ring({ x: e.x, y: e.y, nx: s.n[0], ny: s.n[1] }, 0.5 + e.ext * 0.7); const p = Math.abs(e.ext); this.burst(Math.round(p * 6), e.x, e.y, { v: 1.4 + p, life: 0.6, c: [0.55, 0.48, 0.4], s: 0.11, t: 4 }); if (s.done && !s.feather) this.leap(); }
      else if (e.k === 'hit' && hits++ < 3) { if (e.rist && e.ny < 0) this.nettet(); this.klump.hit(e.v * 0.8, e.nx, e.ny); if (e.mat !== 'gummi') this.snd.hit(e.mat, e.v); const p = Math.min(1, e.v / 25); this.shake = Math.max(this.shake, p * p * 0.5); if (e.v > 5) this.burst(Math.round(3 + p * 14), e.x, e.y, { a: Math.atan2(e.ny, e.nx), v: 1.5 + p * 3.5, life: 0.7, c: [0.5, 0.45, 0.4], s: 0.13, t: 4 }); if (e.v > 9 && ['blank', 'rust', 'messing', 'stein', 'is'].includes(e.mat)) this.burst(12, e.x, e.y, { a: Math.atan2(e.ny, e.nx), v: 7, life: 0.45, c: spark, s: 0.02, t: 3 }); }
      else if (e.k === 'treff') { this.snd.squish(e.s); this.klump.rip = 0.4 + 0.6 * e.s; this.klump.joy = 0; this.shake = Math.max(this.shake, e.s > 0.45 ? e.s * 0.22 : 0); this.dip = 0.25 + e.s * 0.5; }
      else if (e.k === 'gummi') {
        const q = s.shapes[e.id], k = clamp((e.out - 8) / 22, 0, 1); q.sv = e.up ? 9 + 9 * k : -6; this.lift = e.up ? { y: e.y, top: e.y } : null;
        if (!e.up) this.snd.rubber(e.v);
        else { this.snd.bounce(k); this.klump.joy = 0.7 + k; this.klump.flap = 1; this.klump.trail = 0.35 + k; this.klump.strand(e.x, e.y, e.nx, e.ny, 0.5 + k); this.shake = Math.max(this.shake, k * 0.12); this.punch = k; this.ring(e, 1.1 + k * 2.4, e.pf); this.burst(Math.round(8 + k * 30), e.x, e.y, { a: Math.atan2(e.ny, e.nx), sp: 2.4, v: 4 + k * 8, life: 0.5 + k * 0.4, c: [1.6, 0.35, 0.6], s: 0.035, t: 3 }); this.nar.once('tramp', 'Pink things give back everything you bring. Plus a little.'); if (e.pf) { this.klump.flip(s.p.vx < 0 ? -1 : 1, 1, 0.6); this.perfect(e); } }
      }
      else if (e.k === 'stanset') { const K = this.klump; K.knus({ ...e, f: 0.1 }); K.plopp = 0; this.plopp = 0; this.snd.knus(0); this.rumle(0.7, 160); this.shake = Math.max(this.shake, 0.45); this.ring(e, 1.4); this.nar.once('stanset', 'Pressed. Officially. The belt will see you out.', 2); }
      else if (e.k === 'stengt') { this.snd.laast(); this.klump.nei(0.3); this.toast(`Locked. Opens once you have been ${Math.ceil(e.til)} m up`); this.nar.once('stengt', 'A shortcut. It only takes you to places you have already been.', 2); }
      else if (e.k === 'aapnet') { this.snd.aapnet(); this.toast('Somewhere below you, a shortcut unlocked'); }
      else if (e.k === 'hemmelig') { this.snd.secret(); if (e.id === 'strom') this.snd.zap(); this.flash = 0.18; this.burst(30, e.x, e.y, { v: 5, life: 1.1, c: [0.7, 1.5, 0.3], s: 0.05, t: 5 }); if (this.told !== e.id || !this.nar.seen.has('h' + e.id)) { this.nar.seen.add('h' + e.id); this.told = e.id; this.nar.secret(e.id, s.found.size); } this.hud(true); }
      else if (e.k === 'luft') { this.snd.kick(); this.stats.jumps++; this.klump.flip(Math.cos(e.a) < -0.1 ? -1 : 1); this.klump.flap = 1; this.ring({ x: e.x, y: e.y, nx: Math.cos(e.a), ny: Math.sin(e.a) }, 0.8); for (let i = 0; i < 9; i++) { const a = e.a + Math.PI + (Math.random() - 0.5) * 1.3, v = 3 + Math.random() * 4; this.klump.drip(e.x + Math.cos(a) * 0.3, e.y + Math.sin(a) * 0.3, Math.cos(a) * v, Math.sin(a) * v, 0.03 + Math.random() * 0.04); } for (let i = 0; i < 14; i++) this.burst(1, e.x, e.y - 0.2, { a: e.a + Math.PI + (i / 13 - 0.5) * 1.6, sp: 0.1, v: 4, life: 0.45, c: [0.5, 1.1, 0.15], s: 0.05, t: 5 }); }
      else if (e.k === 'klask') { const k = Math.min(1, e.v / 30); this.snd.slam(k); this.shake = Math.max(this.shake, 0.25 + k * 0.7); this.slow = 0.05 + 0.06 * k; this.klump.hit(e.v * 1.2, e.nx, e.ny, { n: 34 }); this.klump.squint = 0.6; this.ring(e, 0.8 + k * 1.6); this.klump.splat(e.x - e.nx * 0.26, e.y - e.ny * 0.26, e.nx, e.ny, 0.2 + 0.22 * k, 60); this.burst(Math.round(6 + 16 * k), e.x, e.y, { a: Math.atan2(e.ny, e.nx), v: 2 + k * 3, life: 0.8, c: [0.5, 0.45, 0.4], s: 0.14, t: 4 }); }
      else if (e.k === 'knust') { // for langt, og for sent på knappen
        const K = this.klump; K.knus(e); K.plopp = 0; this.plopp = 0; this.snd.knus(e.f); this.rumle(0.9, 200); this.shake = Math.max(this.shake, 0.5 + 0.5 * e.f); this.slow = 0.1; for (let i = 0; i < 2; i++) this.ring(e, 1.6 + i * 1.4 + e.f * 2); this.nar.once('knust', 'You are in several places. Give it a moment. Next time, press space just as you land.', 2);
      }
      else if (e.k === 'samlet') { this.snd.samlet(); this.klump.squint = 0.28; this.klump.nope = 0.55; this.klump.flap = 1; this.ring({ x: e.x, y: e.y, nx: 0, ny: 1 }, 0.9); }
      else if (e.k === 'reddet') { // hele fallet snus: stillhet et øyeblikk, så smell
        const k = clamp(e.fall / 40, 0.2, 1), K = this.klump; this.snd.redd(k); this.perfect(e); this.slow = 0.14 + 0.1 * k; this.shake = 0.35 + 0.5 * k; this.punch = 0.6 + k; this.flash = 0.12 + 0.12 * k; K.squint = 0; K.joy = 2; K.trail = 1.4; K.flip(s.p.vx < 0 ? -1 : 1, 2, 0.95);
        this.lift = { y: e.y, top: e.y }; for (let i = 0; i < 3; i++) this.ring(e, 1.4 + i * 1.1 + k * 2.5, true); for (let i = 0; i < 16; i++) { const a = 0.15 + (i / 15) * 2.84, v = 5 + 7 * k * Math.random(); K.drip(e.x + Math.cos(a) * 0.3, e.y, Math.cos(a) * v, Math.sin(a) * v, 0.04 + Math.random() * 0.05); }
        this.burst(Math.round(20 + 30 * k), e.x, e.y, { a: 1.57, sp: 2.9, v: 6 + 8 * k, life: 0.8, c: [0.6, 0.52, 0.42], s: 0.13, t: 4 }); this.nar.once('reddet', 'The ground gave back eighty percent. The rest is a fee.', 2);
      }
      else if (e.k === 'kast') { this.snd.kast(e.l); this.klump.trail = 0; this.klump.hit(5, -Math.cos(e.a), -Math.sin(e.a)); }
      else if (e.k === 'del') { this.snd.del(); this.klump.dele(); this.klump.splat(e.x - e.nx * 0.26, e.y - e.ny * 0.26, e.nx, e.ny, 0.2, 20); }
      else if (e.k === 'ikkedel') { this.klump.nei(); this.snd.nei(0.7); this.nar.once('ikkedel', 'You can only split on something solid. Not in the air, and not on a wall.', 1); }
      else if (e.k === 'kanikke') { // for liten til dette: den tar i, ingenting skjer, og du ser hva som mangler
        this.klump.nei(0.35); this.snd.nei(0.35); if ((this.ikke = (this.ikke || 0) + 1) <= 3 || this.ikke % 8 === 0) { this.mangler = { t: 0 }; this.boble(); } this.nar.smaa(); for (let i = 0; i < 3; i++) this.burst(1, e.x + (Math.random() - 0.5) * 0.4, e.y - 0.25, { a: -1.57, sp: 1.2, v: 1.6, life: 0.4, c: [0.9, 1.0, 0.8], s: 0.05, t: 4 }); if (e.spool >= 0) this.turn[e.spool] = (this.turn[e.spool] || 0) + 0.3;
      }
      else if (e.k === 'knirk') this.snd.knirk();
      else if (e.k === 'brast') { this.snd.brast(); this.shake = Math.max(this.shake, 0.3); this.burst(22, e.x, e.y, { v: 3.4, life: 0.9, c: [0.5, 0.42, 0.3], s: 0.1, t: 4 }); this.nar.once('brast', 'Rotten boards. In fairness, they looked it.', 1); }
      else if (e.k === 'snu') { this.snd.snu(e.opp); this.flash = Math.max(this.flash, 0.1); this.shake = Math.max(this.shake, 0.2); this.klump.flip(s.cx > 0 ? -1 : 1, 1, 0.45); this.snudT = this.time; this.ring({ x: e.x, y: e.y, nx: 0, ny: e.opp ? 1 : -1 }, 2.4); this.burst(34, e.x, e.y, { a: e.opp ? 1.57 : -1.57, sp: 1.4, v: 8, life: 0.7, c: e.opp ? [2.6, 0.9, 2] : [0.8, 2.6, 1.6], s: 0.04, t: 5 }); this.nar.once('snu', 'Up is now down. It is only a direction.'); }
      else if (e.k === 'holdt') { this.snd.fast(); const K = this.klump; K.nei(0.5); K.hit(7, e.nx, e.ny); this.shake = Math.max(this.shake, 0.14); this.rumle(0.35, 120); this.burst(9, e.x - e.nx * 0.4, e.y - e.ny * 0.4, { v: 2.4, life: 0.35, c: [3, 1.5, 0.4], s: 0.02, t: 3 }); this.nar.once('holdt', 'It does not let go. Not while there is current in it.', 1); }
      else if (e.k === 'tomt') { this.snd.tomt(); this.klump.v2 += 2; this.burst(3, e.x, e.y - 0.25, { a: -1.57, sp: 0.8, v: 1, life: 0.3, c: [0.6, 0.6, 0.55], s: 0.05, t: 4 }); }
      else if (e.k === 'kall') { this.snd.kall(); if (e.auto) this.autoHel = true; }
      else if (e.k === 'hel') { // de to halvdelene smelter sammen
        const K = this.klump, a = K.kom ? K.kom.a + Math.PI : -Math.PI / 2; this.snd.hel(); K.hel(a); this.mangler = null; this.rumle(0.5, 120); this.slow = Math.max(this.slow, 0.06); this.shake = Math.max(this.shake, 0.12); this.ring({ x: e.x, y: e.y, nx: Math.cos(a), ny: Math.sin(a) }, 1.3); this.ring({ x: e.x, y: e.y, nx: 0, ny: 1 }, 0.8, true); this.burst(20, e.x, e.y, { v: 4, life: 0.7, c: [0.9, 1.6, 0.4], s: 0.045, t: 5 }); if (e.air) { K.flap = 1; K.flip(s.p.vx < 0 ? -1 : 1, 1, 0.5); } if (this.autoHel) { this.autoHel = false; this.nar.once('autohel', 'New area, whole blob. The rest of you caught up by itself.', 1); }
      }
      else if (e.k === 'knapp') { const b = s.buttons.find((q) => q.id === e.id); this.snd.knapp(e.on); if (s.dev.some((q) => q.knapp === e.id && Math.abs(q.bb[1] - s.cy) < 16)) this.snd.luke(); if (e.on) this.burst(10, e.x, e.y - 0.1, { a: 1.57, sp: 2.6, v: 2.4, life: 0.5, c: hex(b.farge).map((v) => v * 2), s: 0.035, t: 5 }); }
      else if (e.k === 'takt') { const d = Math.min(...s.dev.filter((q) => q.takt !== undefined).map((q) => Math.abs((q.bb[1] + q.bb[3]) / 2 - s.cy))); if (d < 11) this.snd.takt(e.n, 1 - d / 14); }
      else if (e.k === 'seil') { this.snd.seil(); this.klump.hit(6, 0, 1); }
      else if (e.k === 'rives') this.nar.once('rives', 'You were falling too fast. A parachute has to open before you need it.');
      else if (e.k === 'portal') {
        const k = clamp((e.v - 7) / 20, 0, 1), K = this.klump; this.snd.portal(k); for (const i of [e.id, e.to]) s.portals[i].puls = 1; K.q.length = 0; K.path.length = 0; K.trail = 0.6 + k; K.joy = 0.6; this.flash = 0.08 + 0.12 * k; this.punch = 0.4 + 0.6 * k; this.shake = Math.max(this.shake, 0.1 + 0.3 * k); this.lift = null;
        for (const [x, y, a, c] of [[e.x, e.y, e.a, [0.4, 2, 1.4]], [e.x2, e.y2, e.a2, [1.2, 0.8, 2]]]) { this.ring({ x, y, nx: Math.cos(a), ny: Math.sin(a) }, 1.2 + k); this.burst(Math.round(12 + 18 * k), x, y, { a, sp: 1.2, v: 4 + 7 * k, life: 0.6, c, s: 0.04, t: 5 }); }
        this.nar.once('portal', 'The chimneys are connected. Your speed comes along. Nobody has asked why.');
      }
      else if (e.k === 'forbi') this.snd.luke();
      else if (e.k === 'fest') { this.snd.fest(); this.slow = 0.05; this.spin[e.id] = (this.spin[e.id] || 0) + (Math.cos(e.a) < 0 ? 1 : -1) * Math.min(14, 4 + e.v); this.shake = Math.max(this.shake, 0.1); this.klump.hit(6, Math.cos(e.a), Math.sin(e.a)); this.ring({ x: e.x, y: e.y, nx: Math.cos(e.a), ny: Math.sin(e.a) }, 0.55); for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * 2.5; this.klump.drip(e.x + Math.cos(a) * 0.4, e.y + Math.sin(a) * 0.4, Math.cos(a) * v, Math.sin(a) * v, 0.02 + Math.random() * 0.025); } }
      else if (e.k === 'slipp2') { this.snd.slipp(e.c); this.punch = -0.12 - 0.2 * e.c; }
      else if (e.k === 'slynget') {
        const k = clamp((e.v - 8) / 12, 0, 1), dir = Math.cos(e.a) < -0.05 ? -1 : 1, K = this.klump; this.snd.slynge(k); K.trail = 0.7 + k; K.joy = 0.8 + k; K.flap = 1; K.flip(dir, k > 0.55 ? 2 : 1, 0.55 + 0.35 * k); K.hit(8, Math.cos(e.a), Math.sin(e.a)); K.strand(e.x, e.y, Math.cos(e.a), Math.sin(e.a), 0.6 + k); this.spin[e.id] = -dir * (18 + 22 * k); this.stats.jumps++;
        this.slow = 0.05 + 0.04 * k; this.shake = Math.max(this.shake, 0.1 + 0.25 * k); this.punch = 0.5 * k; this.lift = Math.sin(e.a) > 0.4 ? { y: e.y, top: e.y } : null; this.ring({ x: e.x, y: e.y, nx: Math.cos(e.a), ny: Math.sin(e.a) }, 1.0 + 1.4 * k);
        for (let i = 0; i < 10 + 16 * k; i++) this.burst(1, e.x, e.y, { a: e.a + (Math.random() - 0.5) * 0.7, sp: 0.1, v: 7 + Math.random() * 15 * (0.4 + k), life: 0.35, c: i % 3 ? [3, 1.9, 0.6] : [1.4, 2.6, 0.8], s: 0.04, t: 6 });
        for (let i = 0; i < 10; i++) { const a = e.a + (Math.random() - 0.5) * 1.1, v = 3 + Math.random() * 6; K.drip(e.x, e.y, Math.cos(a) * v, Math.sin(a) * v, 0.025 + Math.random() * 0.04); }
      }
      else if (e.k === 'port') { this.snd.port(); this.shake = Math.max(this.shake, 0.2); this.nar.once('port', 'It closed behind you. Someone wishes you well.'); this.stats.check = { x: s.cx, y: s.cy }; this.rumle(0.4, 150); }
      else if (e.k === 'riv') { this.snd.snap(); this.klump.hit(9, 0, 1); this.shake = Math.max(this.shake, 0.18); }
      else if (e.k === 'skutt') this.shake = 0.4;
      else if (e.k === 'knekk') { this.snd.snap(); this.burst(18, e.x, e.y, { v: 5, life: 0.6, c: [1.6, 0.6, 0.2], s: 0.025, t: 3 }); this.nar.once('knekk', 'Rust is just iron that gave up.'); }
      else if (e.k === 'smell') { this.snd.pop(); this.burst(22, e.x, e.y + 1, { v: 5, life: 0.6, c: [1.6, 0.35, 0.4], s: 0.04, t: 5 }); }
      else if (e.k === 'glimt') { this.snd.stjerne(2); this.burst(14, e.x, e.y, { v: 3.6, life: 0.6, c: [3, 2, 0.8], s: 0.03, t: 6 }); this.klump.joy = Math.max(this.klump.joy, 0.6); }
      else if (e.k === 'dun') { this.snd.dun(); this.burst(26, e.x, e.y, { v: 2.6, life: 2.2, c: [1.5, 1.35, 1.1], s: 0.05, t: 5 }); this.burst(22, e.x, e.y, { v: 5.5, life: 0.9, c: [3.2, 2.1, 0.7], s: 0.035, t: 6 }); this.klump.joy = Math.max(this.klump.joy, 1); this.nar.dun(s.got.size); this.flash = 0.12; this.hud(true); this.slow = 0.08; this.rumle(0.4, 180); this.ring({ x: e.x, y: e.y, nx: 0, ny: 1 }, 1.4, true); if (s.got.size === 12) this.toast('Twelve feathers: one more hop in the air'); if (s.got.size === this.level.dun.length) this.toast('Every feather. Someone is going to be very happy'); }
      else if (e.k === 'ror') { this.snd.snap(); this.nar.pipe(); this.pipeFrom = e.y; }
      else if (e.k === 'ut') { this.snd.gun(); this.shake = 0.5; this.burst(26, e.x, e.y, { a: e.a, v: 6, life: 0.9, c: e.id === 'strom' ? [1, 1.6, 3] : [0.4, 0.5, 0.55], s: e.id === 'strom' ? 0.05 : 0.16, t: e.id === 'strom' ? 5 : 4 }); }
      else if (e.k === 'reir') this.nest();
      else if (e.k === 'landet') this.landed(e.v);
    }
    this.snd.k = 1; while ((this.plopp || 0) < (this.klump.plopp || 0)) this.snd.bit(this.plopp++);
  }

  // En trykkbølge langs flaten du skjøt fra
  ring(e, size, gold) { this.rings.push({ x: e.x - e.nx * 0.2, y: e.y - e.ny * 0.2, a: Math.atan2(e.ny, e.nx) - Math.PI / 2, size, t: 0, gold }); }
  // Trykket satt akkurat idet du traff
  perfect(e) { this.snd.perfect(); this.slow = 0.11; this.flash = Math.max(this.flash, 0.1); this.klump.joy = 1.6; this.klump.rip = 1; for (let i = 0; i < 26; i++) this.burst(1, e.x, e.y, { a: (i / 26) * 6.283, sp: 0.05, v: 7, life: 0.55, c: [2.4, 1.7, 0.4], s: 0.05, t: 5 }); }
  // Viser hvor høyt spretten tok deg, når du er på toppen
  height() {
    const s = this.sim, l = this.lift; if (!l) return; if (s.cy > l.top) { l.top = s.cy; return; } if (l.shown || s.p.vy > -0.5) return; l.shown = true;
    const m = l.top - l.y; if (m < 7) return; const b = $('hopp'), p = this.r.project(s.cx, s.cy + 1.1); b.textContent = `${Math.round(m)} m`; b.style.left = `${p[0] * 100}%`; b.style.top = `${p[1] * 100}%`; b.style.fontSize = `${Math.min(110, 38 + m * 2.6)}px`; b.classList.remove('vis'); void b.offsetWidth; b.classList.add('vis');
    this.nar.once('hoyt' + (m > 18), m > 18 ? 'You fell upwards. That is the closest you have been to being a bird.' : 'There you go. Falling is just speed in a bad direction.');
  }

  nest() { this.mode = 'reir'; document.body.dataset.mode = 'reir'; const E = this.level.end, left = this.sim.cx < E.x, n = this.sim.got.size + 1; this.sim.antall = n; this.gift = { t: 0, klar: 18, n, wing: 0, x: E.x + (left ? 0.75 : -0.75), y: E.y - 0.1 }; this.nar.quiet(); this.snd.bird(); }
  leap() { this.sim.feather = true; this.sim.featherT = 0; this.sim.landed = false; this.linjer = 0; $('fall').classList.remove('vis'); this.sim.grip = null; this.sim.launch = 0; this.mode = 'fjaer'; document.body.dataset.mode = 'fjaer'; this.klump.bare = true; this.landT = 0; this.nar.quiet(); this.credits = this.makeCredits(); this.newRecord(); store.set({ v: 6, opt: this.opt, wins: this.wins + 1, record: this.record, seen: [...this.nar.seen] }); }
  // Rekorden føres for hver modus. Har du vært innom Lett, teller turen som Lett
  get mode2() { return this.stats.easy ? 'lett' : 'hard'; }
  newRecord() { const k = this.mode2; this.record[k] = Math.min(this.record[k] || Infinity, this.stats.time); }
  setEasy(on) { this.opt.easy = this.sim.easy = on; if (on) this.stats.easy = true; else if (this.stats.time < 5) this.stats.easy = false; this.sim.ports(); }
  makeCredits() {
    const s = this.stats, n = this.sim.antall;
    return [[Y(236), 'It took you', tid(s.time)], [Y(209), 'You jumped', s.jumps === 1 ? 'once' : `${s.jumps} times`], [Y(182), s.falls ? 'You fell' : 'You did not fall', s.falls ? `${s.falls === 1 ? 'once' : `${s.falls} times`}, ${Math.round(s.fallen)} metres in all` : 'Not once. Who are you?'], [Y(155), s.worst > 5 ? 'The worst one was' : 'The worst part was waiting', s.worst > 5 ? `${Math.round(s.worst)} metres` : 'for the pendulum'], [Y(128), 'Feathers returned', n === 1 ? 'one' : n === 25 ? 'every single one' : `${n} of 25`], [Y(100), 'Lifted by', n === 1 ? 'stubbornness' : ['', 'optimism', 'most of a wing', 'two good wings', 'everything it had lost'][this.sim.grad]], [70, 'feather', '1. something you lose'], [42, 'feather', '2. something you give back']];
  }
  landed(v) {
    this.landedCam = true; this.mode = 'slutt'; document.body.dataset.mode = 'hjem'; this.landT = 0; this.wins++; this.opt.tut = this.opt.tutValgt = false; this.bryter(); this.klump.gold = true; this.sim.p.vx = 0; const g = this.sim.grad; if (g < 2) { this.snd.slam(0.7); this.shake = 0.7; this.burst(30, this.sim.cx, this.sim.cy, { a: 1.57, v: 5, life: 0.9, c: [0.5, 0.45, 0.4], s: 0.15, t: 4 }); this.klump.hit(24, 0, 1, { n: 34 }); } else this.snd.dun();
    const n = this.sim.antall; $('slutt').querySelector('h2').textContent = ['One feather. One very short thank you.', 'It flew. Nobody said how.', 'Blobs can fly. With a little help.', 'Best friends, by any measure.', 'Birds of a Feather.'][g];
    $('sluttstat').textContent = `${this.stats.easy ? 'Lame' : 'Hardcore'} · ${tid(this.stats.time)} · ${this.stats.falls} ${this.stats.falls === 1 ? 'fall' : 'falls'} · ${n} of 25 feathers · ${this.sim.found.size} of ${SNARVEIER} shortcuts${this.wins > 1 ? ` · record ${tid(this.record[this.mode2])}` : ''}`; $('mer').textContent = ['Bring it more feathers. It flies better, and it says more.', 'A few more feathers, and it might even steer.', 'It flies well. It has seen the sky with all its feathers, though. Once.', 'So close to all of them. It would never mention it.', ''][g];
    this.kart(klokke);
  }

  // --- Hvert bilde ----------------------------------------------------------------------
  tick(now) {
    const raw = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.time += raw;
    const s = this.sim; let dt = raw * (this.sakte ?? 1);
    if (this.slow > 0) { this.slow -= raw; dt *= 0.25; }
    const run = this.mode !== 'pause';
    this.r.camera(this.cam, this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight));
    if (run) {
      this.read(); this.omraadeStep(raw); if (this.gap) this.gapStep(raw); this.igjen(raw); this.laerStep(raw); this.acc += dt; let n = 0;
      while (this.acc >= P.H && n < 24) { s.step(); this.acc -= P.H; n++; if (this.tap || this.tapE) { this.tap = this.tapE = false; this.read(); } } // et kjapt trykk varer minst ett steg
      this.rate = Math.abs(s.vis.vs) * 0.3;
      this.events(); this.height(); this.umbrella(); this.klump.update(s, dt); if (this.klump.klikk) { this.klump.klikk = false; this.snd.klikk(); this.ring({ x: s.cx, y: s.cy + 0.1, nx: 0, ny: 1 }, 0.7); } this.track(dt);
    }
    if (this.cut) this.introStep(raw); if (this.mode === 'reir' && this.gift) this.giftStep(raw); if (this.mode === 'slutt') this.hjemStep(raw);
    if (this.cut) this.introCam(); else if (this.mode === 'slukt') this.gapCam(); else this.camera(raw); this.snorStep(raw); if (run && !this.cut) { this.mutterStep(raw); this.fallmeter(); this.sammenlign(); if (s.feather && this.mode === 'fjaer') this.flukt(raw); } this.follow(raw);
    if (run) this.nar.update(raw, this);
    this.draw(run ? dt : 0); this.pek(raw);
    this.perf(raw);
  }

  track(dt) {
    const s = this.sim, y = s.cy;
    if (this.playing && !s.feather) this.stats.time += dt;
    let zi = 0; ZONES.forEach((z, i) => { if (y > z.y) zi = i; });
    if (zi !== this.zoneI) { if (zi > this.zoneI && s.grip && this.playing) { this.zoneI = zi; const z = ZONES[zi]; (this.stats.split ||= {})[zi] ??= this.stats.time; if (!this.nar.seen.has('navn' + z.id)) { this.nar.seen.add('navn' + z.id); this.hud(); this.nyttOmraade(zi); return; } this.nar.zone(z.id); } else if (zi < this.zoneI) { this.zoneI = zi; if (this.playing && !s.feather && !s.grip && s.top - y > 9) this.toast(`${ZONES[zi].name}. Again.`); } }
    if (!s.feather && s.still > 0.25) {
      const fall = this.restY - y;
      if (fall > 4.5 && this.playing) { this.stats.falls++; this.stats.fallen += fall; this.stats.worst = Math.max(this.stats.worst, fall); this.streak = 0; this.topGrip = y; this.nar.fell(fall); this.hud(true); }
      this.restY = y;
      if (y > this.stats.best) { if (y > this.stats.best + 3 && this.stats.best > 6) this.snd.best(); this.stats.best = y; }
    } else if (y > this.restY) this.restY = Math.max(this.restY, s.grip ? y : this.restY);
    if (s.feather) { const c = this.credits.find((q) => y < q[0] && y > q[0] - 11 && !q.done); if (c) { c.done = true; this.credit(c); } }
    this.saveT = (this.saveT || 0) + dt; if (this.saveT > 1.5) { this.saveT = 0; if (this.playing) this.save(); }
    const cy = this.cam.y, lys = (cy > Y(s.feather ? 82 : 96) && cy < Y(126)) || (cy > Y(149) && cy < Y(s.feather ? 188 : 184)); if (lys !== this.lys) { this.lys = lys; document.body.classList.toggle('lys', lys); }
    this.hud();
  }

  banner(t) { const b = $('sone'); b.textContent = t; b.classList.remove('vis'); void b.offsetWidth; b.classList.add('vis'); }
  credit(c) { const b = $('kred'); b.firstElementChild.textContent = c[1]; b.lastElementChild.textContent = c[2]; b.classList.remove('vis'); void b.offsetWidth; b.classList.add('vis'); }
  hud(force) { const h = meter(this.sim.cy - 0.1), b = meter(this.stats.best); { const y = Math.max(0, this.sim.cy - 0.1), f = Math.round((y - Math.floor(y)) * 40) / 40; if (f !== this.hf) { this.hf = f; $('meterstrek').style.strokeDashoffset = 1 - f; } $('hud').classList.toggle('ned', !this.sim.grip && this.sim.p.vy < -9); } if (h !== this.hh || b !== this.hb || force) { const ho = this.hh; this.hh = h; this.hb = b; this.siffer($('m'), String(h), ho); $('best').textContent = b > h + 2 ? `best ${b}` : ''; } if (force) { const S = this.sim; $('dun').textContent = [S.got.size && `${S.got.size} of ${this.level.dun.length} feathers`, S.found.size && `${S.found.size} of ${SNARVEIER} shortcuts`].filter(Boolean).join(' · '); } if (this.opt.timer) { const k = klokke(this.stats.time); if (k !== this.ut) { this.ut = k; $('urt').innerHTML = [...k].map((c) => `<i class="${/\d/.test(c) ? '' : 'p'}">${c}</i>`).join(''); $('viser').style.transform = `rotate(${this.stats.time * 6}deg)`; } } }
  // Hvert siffer er et hjul som ruller, og hele tallet hopper for hver meter du vinner
  siffer(e, t, fra) {
    while (e.children.length > t.length) e.firstElementChild.remove(); while (e.children.length < t.length) { const q = document.createElement('i'); q.innerHTML = `<span>${[...'0123456789'].join('<br>')}</span>`; e.prepend(q); }
    [...t].forEach((c, i) => { e.children[i].firstElementChild.style.transform = `translateY(${-c * 10}%)`; }); e.setAttribute('aria-label', t); if (+t > (fra ?? 1e9)) { const r = +t >= Math.floor(this.stats.best); e.classList.remove('opp', 'rek'); void e.offsetWidth; e.classList.add(r ? 'rek' : 'opp'); }
  }

  camera(dt) {
    const s = this.sim, c = this.cam, asp = this.r.canvas.clientWidth / Math.max(1, this.r.canvas.clientHeight);
    this.titleK += ((this.mode === 'tittel' ? 1 : 0) - this.titleK) * Math.min(1, dt * 1.6);
    const wide = clamp(1.25 / asp, 1, 1.75), vx = s.p.vx, vy = s.p.vy;
    // Bildet står stille mens du hopper: det følger stedet du hoppet fra, og flytter seg bare når du er på vei ut av det
    const A = (this.anker ||= { x: s.cx, y: s.cy }), far0 = Math.hypot(A.x - s.cx, A.y - s.cy) > 30; if (far0) { A.x = s.cx; A.y = s.cy; } if (s.grip && s.still > 0.05) { const k = 1 - Math.exp(-dt * 3.2); A.y += (s.cy - A.y) * k; }
    A.x = clamp(A.x, s.cx - 1.3, s.cx + 1.3); if (s.moving || (s.grip && s.still > 0.3)) A.x += (s.cx - A.x) * (1 - Math.exp(-dt * 2)); A.y = clamp(A.y, s.cy - 3.3, s.cy + 1.4);
    let tx = A.x * 0.82, ty = Math.max(3.9, A.y + 1.7 + clamp((vy + 9) * 0.28, -4.5, 0)), td = 20 * wide + clamp(-vy - 14, 0, 16) * 0.35;
    if (s.knust) { td *= 0.8; ty -= 0.3; }
    if (s.feather) { td = 25 * wide; ty = Math.max(this.landedCam ? 3.0 : 4.2, s.cy - 1.2); const E = this.level.end; if (s.featherT < [1.5, 0.8, 0, 0, 0][s.grad]) { ty = E.y + 0.4; tx = E.x; td = 14 * wide; } if (s.grad === 4 && s.featherT < 5.0) { ty = E.y + 1.6; tx = E.x; td = 32 * wide; } }
    if (this.mode === 'reir') { td = 13 * wide; tx = this.level.end.x; ty = s.cy + 0.3; }
    if (this.landedCam) { const k = glatt((this.landT - 1) / 2.5); td = (12 + 9 * k) * wide; ty = 1.6 + 2.2 * k; tx = s.cx * 0.6 - 2.9 * k; }
    if (this.look) { this.pan.x = clamp(this.pan.x + this.pan.vx * dt * 15, -9, 9); this.pan.y = clamp(this.pan.y + this.pan.vy * dt * 18, -22, 26); tx = s.cx * 0.4 + this.pan.x; ty = Math.max(6, s.cy + 3 + this.pan.y); td = 34 * wide; } else this.pan.x = this.pan.y = 0;
    if (this.zoneI >= 4 && !s.feather) td *= 1.05; if (!s.feather && this.mode === 'spill') { td += 4.5 * this.hoyt; ty -= 0.8 * this.hoyt; }
    if (this.pust !== undefined && this.mode === 'spill') { const u = this.pust / 5, k = Math.sin(clamp(u, 0, 1) * Math.PI) ** 2; td += 3.2 * k; ty += 0.7 * k; } // nytt område: kameraet puster ut mens du spiller videre
    if (this.mode === 'spill' || this.mode === 'pause') { [tx, ty, td] = this.utsyn(tx, ty, td, dt, asp); [tx, ty, td] = this.laerCam(tx, ty, td, dt, asp); }
    const k = this.titleK; tx = tx * (1 - k) - (asp < 1.2 ? 8.6 : 11) * k; ty = ty * (1 - k) + (asp < 1 ? 3.2 : 4.5) * k; td = td * (1 - k) + Math.max(21.5, 16.6 / asp) * k;
    c.bx ??= tx; c.by ??= ty; const q = (r) => 1 - Math.exp(-dt * r), far = Math.abs(ty - c.by);
    if (far > 40) { c.bx = tx; c.by = ty; }
    c.bx += (tx - c.bx) * q(4.2); c.by += (ty - c.by) * q(4.6 + far * 1.3); c.dist += (td - c.dist) * q(2.2); if (this.punch) { c.dist -= Math.min(0.5, this.punch * 0.5); this.punch = 0; } if (this.dip) { c.by -= this.dip * 0.2; this.dip = 0; }
    this.shake *= Math.exp(-dt * 7); const m = this.opt.shake ? this.shake : 0, t = this.time;
    c.x = c.bx + Math.sin(t * 61) * m * 0.35; c.y = c.by + Math.sin(t * 73 + 1) * m * 0.35; c.roll = Math.sin(t * 47) * m * 0.012 + (s.grip && !this.look ? Math.sin(t * 0.55) * 0.011 * this.hoyt * (s.cy < Y(232) ? 1 : 0.4) : 0);
    c.ox = Math.sin(t * 0.21) * 0.35 - c.bx * 0.06; c.oy = 0.9 + Math.sin(t * 0.17) * 0.2;
    if (this.done0 !== s.done) this.done0 = s.done;
    this.dawn += ((s.done ? 1 : 0) - this.dawn) * q(0.5); this.z += ((s.feather ? 2.6 : 0) - this.z) * q(1.2); this.flash *= Math.exp(-dt * 3);
  }

  follow(dt) {
    const s = this.sim, sp = Math.hypot(s.p.vx, s.p.vy); let mg = 0, w = 0;
    for (const m of s.magnets) { const o = s.magPos(m), d = Math.hypot(o.x - s.cx, o.y - s.cy); if (d < 11 && s.magnetState(m)) mg = Math.max(mg, 1 - d / 11); if (m.gun) { const st = s.magnetState(m); if (st && !m.was && d < 12) this.snd.gun(); m.was = st; } }
    this.gust = [0, 0]; for (const q of s.winds) if (s.cy > q.y0 - 3 && s.cy < q.y1 + 3) { const g = s.windState(q), d = Math.max(0, q.x0 - s.cx, s.cx - q.x1); w = Math.max(w, g * Math.max(0, 1 - d / 6) ** 2 * (q.opp ? 1 : 0.6)); this.gust = [q.vx * g, q.vy * g]; }
    for (const g of s.level.gears) if (g.motion.kind === 'tick') { const n = Math.floor(s.t / g.motion.period); if (n !== g.was) { g.was = n; const d = Math.hypot(g.x - s.cx, g.y - s.cy); if (d < 13 && this.mode !== 'pause') this.snd.tick(1 - d / 13); } }
    if (s.cy > Y(84) && s.cy < Y(170) && Math.random() < dt * 0.06) this.snd.fjernfugl(); if (s.cy > Y(189) && s.cy < Y(211)) { const f = s.felt(s.p, s.t); this.gust = [0, f[1] > 0 ? 5 : -1.5]; }
    this.vind = (this.vind || 0) + ((s.feather ? 0.6 : w) - (this.vind || 0)) * Math.min(1, dt * 1.6); // vinden kommer og går mykt, og høres bare i nærheten
    this.snd.update({ dt, speed: sp, wind: this.vind, rain: this.regn || 0, skjerm: clamp(this.klump.par, 0, 1), magnet: mg, pipe: !!s.pipe, held: s.charging, rate: this.rate || 0, stress: this.heat(), zone: this.zoneI, rom: this.cut ? 0 : clamp((s.cy - Y(208)) / 25, 0, 1), feather: s.feather });
    for (const b of this.birds) {
      b.t += dt; const d = Math.hypot(b.x - s.cx, b.y - s.cy);
      if (b.st === 'sitt' && d < 2.0) { b.st = 'fly'; b.t = 0; b.vx = b.x < s.cx ? -3 : 3; b.vy = 4; b.dir = Math.sign(b.vx); if (this.playing) this.snd.bird(); }
      if (b.st === 'fly') { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += Math.sin(b.t * 2) * dt * 3; if (b.t > 14 && d > 5) { b.st = 'sitt'; b.x = b.peg.x; b.y = b.peg.y + 0.12; } }
    }
  }

  heat() { return this.sim.charging ? this.sim.charge : 0; }

  draw(dt) {
    const s = this.sim, t = this.time, items = [], it = (mesh, m, tint, x) => items.push({ mesh, m, tint, x }), y0 = this.cam.y, near = (y, r = 12) => Math.abs(y - y0) < r;
    for (const [i, g] of s.level.gears.entries()) if (near(g.y)) it('hjul' + i, mat(g.x, g.y, 0, s.motionAngle(g.motion)));
    for (const d of this.scene.dyn) if (near(d.y, 14)) { if (d.kind === 'bakhjul') it(d.mesh, mat(d.x, d.y, d.z, s.t * d.sp), [0.13, 0.2, 0.22, 1]); else { const m = this.stats.time / 60; it(d.mesh, mat(d.x, d.y, d.z, -(d.min ? (m / 60) * 6.2832 : (m / 720) * 6.2832))); } }
    const q = [0, 0];
    s.pegs.forEach((p, i) => {
      if (!near(p.y, 13)) return; const st = s.pegState[i]; s.pegPos(i, s.t, q);
      if (p.kind === 'rusten' && st.gone <= 0) { const k = st.timer / p.life, j = k > 0 ? Math.sin(t * 90) * 0.035 * k : 0; it('rusten', mat(q[0] + j, q[1], 0, j * 4), mix([1, 1, 1], [1.6, 0.5, 0.3], k).concat(1), [k * 0.6, 0, 0, 1]); }
      else if (p.kind === 'ledning') it('ledning', mat(q[0], q[1], 0));
      else if (p.kind === 'ballong' && st.gone <= 0) { const k = st.timer / p.life, b = 1 + 0.12 * k + (k > 0.65 ? Math.sin(t * 60) * 0.025 : 0), c = [hex(0xff6a4d), hex(0xffb03b), hex(0x4bb8b0), hex(0xf0567d)][i % 4]; it('ballong', mat(q[0], q[1] + Math.sin(t * 1.1 + i) * 0.00, 0, Math.sin(t * 0.9 + i) * 0.06 + (s.grip?.peg === i ? 0 : this.gust[0] * -0.02), b), [...c, 1], [0.05 + k * k * 0.7, 0, 0, 1]); }
    });
    // Snellene: spinner når du slynger deg, lyser når du er nær nok til å gripe
    let reach = -1; if (s.grip) reach = s.bakkesnelle(); else if (!s.sling && !s.sq && !s.pipe) reach = s.reach();
    s.spools.forEach((p, i) => {
      if (!near(p.y, 13) || (this.cut?.t < 19 && p.y > Y(118))) return; // ballongene er ikke med i filmen
      s.spoolPos(i, s.t, q); this.spin[i] = (this.spin[i] || 0) * Math.exp(-dt * 1.3); this.turn[i] = (this.turn[i] || 0) + this.spin[i] * dt; const mine = s.sling?.id === i, stretch = mine ? s.charge : 0, vri = p.vri = (p.vri || 0) + ((mine && s.sling.ph === 1 ? Math.floor(s.charge * 3 + 1e-6) * 0.7 + s.charge * 0.5 : 0) - (p.vri || 0)) * (1 - Math.exp(-dt * (mine ? 26 : 9))); // snella skrus bakover, hakk for hakk
      if (p.look === 'pendel') it('pendel', mat(q[0], q[1], -0.2, s.motionAngle(p.motion))); if (p.look === 'drage') it('drage', mat(q[0], q[1], 0, Math.sin(t * 0.9) * 0.05));
      it('snelle', mat(q[0] - (mine ? Math.cos(s.ang) * 0.05 * stretch : 0), q[1] - (mine ? Math.sin(s.ang) * 0.05 * stretch : 0), 0, this.turn[i] + vri, 1 + 0.06 * stretch));
      p.lys = (p.lys || 0) + ((reach === i ? 1 : 0) - (p.lys || 0)) * Math.min(1, dt * 18); if (p.lys > 0.02) { const z = 1.45 - 0.45 * p.lys + 0.04 * Math.sin(t * 14); it('halo', mat(q[0], q[1], 0, 0, z, z, 1), [1, 0.8, 0.35, 1], [1.4 * p.lys, 0, 0, 1]); }
    });
    this.devices(it, near, dt);
    for (const g of s.gates) { g.k = g.k ?? (g.off ? 0 : 1); g.k += ((g.off ? 0 : 1) - g.k) * (1 - Math.exp(-dt * 7)); if (g.k > 0.01 && near(g.top, 14)) for (const sd of [-1, 1]) it('port' + g.gate, mat(sd * 11.4 * (1 - g.k), g.top, 0, 0, sd, 1, 1)); }
    this.pressa(it, near, t);
    this.level.magnets.forEach((q) => { if (!near(q.y)) return; const m = q.motion ? { ...q, ...s.magPos(q) } : q; if (q.kran) it('katt', mat(m.x, 32.55, 0)); const st = s.magnetState(m), cyc = (m.cycle || [[1, 1]]).reduce((a, c) => a + c[1], 0), ph = (s.t + (m.phase || 0)) % cyc, ch = m.gun ? clamp((ph - cyc + 0.9) / 0.9, 0, 1) : 0; it('magnet', mat(m.x, m.y, 0)); const on = st !== 0; it('magnetring', mat(m.x, m.y, 0, 0, on ? 1.05 + Math.sin(t * 40) * 0.03 : 1), m.gun ? [1, 0.12, 0.25, 1] : m.naar ? [0.6, 0.45, 1, 1] : [1, 0.5, 0.12, 1], [on ? 6 : ch * 3 * (0.5 + 0.5 * Math.sin(t * 40)) - 0.75, 0, 0, 1]); });
    // Dunfjærene gløder, drysser litt gull og lener seg mot deg når du kommer nær
    for (const d of this.level.dun) if (s.got.has(d.id) && near(d.y)) { const w = clamp((s.t - (s.glimt[d.id] ?? -9)) / 2.5, 0, 1); for (let i = 0; i < 3; i++) { const a = t * 1.1 + i * 2.094, r = 0.26 + 0.06 * Math.sin(t * 1.7 + i); it('prikk', mat(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r, 0, 0, 0.034 * w), [1, 0.82, 0.45, 1], [1.5, 0, 0, 0.7 * w]); } }
    this.dunlys = []; for (const d of this.level.dun) if (!s.got.has(d.id) && near(d.y)) {
      const dx = s.cx - d.x, dy = s.cy - d.y, l = Math.hypot(dx, dy) || 1, n = clamp(1 - (l - 0.8) / 4.2, 0, 1), k = n * n * (3 - 2 * n), puls = 0.5 + 0.5 * Math.sin(t * 2.1 + d.id), z = 1.08 + 0.05 * puls + 0.16 * k;
      const x = d.x + (dx / l) * 0.3 * k, y = d.y + (dy / l) * 0.3 * k + Math.sin(t * 1.4 + d.id) * 0.12;
      it('dun', mat(x, y, 0, 0.6 + Math.sin(t * 0.8 + d.id) * 0.3, z, z, z, t * 0.9 + (d.snurr = (d.snurr || 0) + dt * 3.2 * k)), [1.3, 0.98, 0.5, 1], [0.42 + 0.14 * puls + 0.2 * k, 0, 0, 1]);
      this.dunlys.push({ l, x, y, z: -0.55, R: 3.6 + 0.8 * k, c: [2.6, 1.75, 0.7].map((v) => v * (0.75 + 0.2 * puls + 0.55 * k)), halo: 0.95 + 0.4 * k });
      if (this.mode !== 'pause' && Math.random() < dt * (2.2 + 7 * k)) this.burst(1, x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.7, { a: 1.57, sp: 1.2, v: 0.5, life: 1.3, c: [2.6, 1.8, 0.7], s: 0.022, t: 5 });
    }
    if (this.cut) this.drawIntro(it); this.drawFriend(it, near, t); this.drawOppe(it, near, t, dt); this.drawFisk(it, near, t);
    if (near(6, 14)) { const fl = this.neon = Math.sin(t * 1.3) > -0.93 || Math.sin(t * 57) > 0 ? 1 : 0.25; this.skilt(it, fl); }
    for (const b of this.birds) if (near(b.y)) this.bird(it, b.x, b.y, 0.05, b.dir, b.st === 'fly' ? t * 19 + b.ph : null);
    if (s.feather || this.mode === 'slutt') for (let i = 0; i < [0, 0, 3, 6, 9][s.grad]; i++) { const a = t * 0.5 + i * 1.05, r = 3 + Math.sin(t * 0.4 + i) * 1.2, k = clamp((s.featherT || 0) / 5 - 0.2 * i, 0, 1); this.bird(it, s.cx + Math.cos(a) * r + (1 - k) * 16, s.cy + 1 + Math.sin(a * 1.3) * 1.7 + (1 - k) * 7, this.z + Math.sin(a) * 1.8, Math.sin(a) > 0 ? -1 : 1, t * 18 + i); }
    if (this.stats.best > 8 && this.stats.best > s.cy + 2) it('merke', mat(10.6, this.stats.best, 0.5, Math.PI, 0.9), [1, 0.15, 0.35, 1], [1, 0, 0, 1]);

    // Klumpen
    const heat = this.heat(); this.hot = (this.hot || 0) + (heat - (this.hot || 0)) * 0.35;
    let geo = this.empty; geo.v.length = geo.i.length = 0;
    const K = this.klump; K.geo.v.length = K.geo.i.length = 0;
    for (const q of [...this.level.secrets, ...this.level.launchers]) if (q.til && !q.bird && s.stengt(q)) { const m = q.mouth || q.box, y = (m[1] + m[3]) / 2; if (near(y, 14)) it('hengelas', mat((m[0] + m[2]) / 2, y, 0.62, 0.12 * Math.sin(t * 1.3 + y))); }
    const way = s.pipe && this.level.secrets.find((q) => q.id === s.pipe.id);
    if (s.pipe && !way?.bird) {
      if (way?.id === 'vask') this.shake = 0.22;
      if (way?.spark) { it('prikk', mat(s.p.x, s.p.y, 0.1, 0, 0.2, 0.2, 0.2), [0.6, 0.85, 1, 1], [5, 0, 0, 1]); this.burst(2, s.p.x, s.p.y, { v: 5, life: 0.3, c: [1.5, 2.4, 4], s: 0.03, t: 3 }); }
      else if (!way?.hide) it('prikk', mat(s.p.x, s.p.y, way ? 0.55 : 0.1, 0, way ? 0.3 : 0.42, way ? 0.3 : 0.42, 0.25), [0.55, 0.95, 0.15, 1], [0.5, 0, 0, 1]);
    }
    if (!s.pipe || way?.bird) {
      K.build(this.hot, this.z); K.draw(it, near, K.bare ? 0 : s.got.size);
      const sp = Math.hypot(s.p.vx, s.p.vy); if (dt > 0 && sp > 12 && !s.grip) for (let i = 0; i < Math.min(3, sp / 11); i++) { const o = (Math.random() - 0.5) * 0.8; this.r.emit({ x: s.cx - s.p.vy / sp * o - s.p.vx * 0.02, y: s.cy + s.p.vx / sp * o - s.p.vy * 0.02, vx: s.p.vx * 0.55, vy: s.p.vy * 0.55, life: 0.22, c: K.gold ? [2.4, 1.6, 0.5] : [1.2, 2.2, 0.6], s: 0.014, t: 1 }); }
      // Siktelinjen
      if (s.charging) this.sikte(it, t);
    }
    this.lading(it, t, dt); this.tegnLaer(it, t); this.skimmer(dt); this.halvboble();
    this.beads(it, dt); this.nett(it, near, t, dt); this.savn(it, dt);
    this.rings = this.rings.filter((r) => (r.t += dt) < 0.45);
    for (const r of this.rings) { const u = r.t / 0.45, e = 1 - (1 - u) ** 3, z = 0.25 + r.size * e; it('trykk', mat(r.x, r.y, 0.05, r.a, z, z, z), r.gold ? [1, 0.75, 0.2, 1] : [1, 0.97, 0.88, 1], [r.gold ? 1.6 : 0.2, 0, 0, (1 - u) ** 1.5 * 0.7]); }
    // Trampolinene fjærer. Mens du ligger på dem, følger de deg ned
    for (const g of s.shapes) if (g.mat === 'gummi' && near(g.pivot[1], 15)) { const h = Math.min(dt, 0.033); g.sv = (g.sv || 0) + (-(g.sq || 0) * 420 - (g.sv || 0) * 9) * h; g.sq = clamp((g.sq || 0) + g.sv * h, -0.55, 0.45); if (s.sq?.id === g.id && !s.sq.slam) { g.sq = (-s.sq.D * (s.sq.c ?? 0)) / s.sq.high; g.sv = 0; } it('gummi' + g.id, mat(g.pivot[0], g.pivot[1], 0, 0, 1 - g.sq * 0.25, 1 + g.sq, 1), Array(3).fill(s.pads[g.id] ? 0.72 : 1).concat(1)); } // en brukt trampolin blekner til du får feste igjen
    this.hints(it, near, dt);
    this.wires(geo, near);
    const e = envAt(this.cut?.t > 5.4 && this.cut.t < 10.8 ? Y(118) : this.cam.y, this.dawn * (s.feather || this.mode === 'slutt' ? 1 : 0.4));
    const lamps = [...this.level.lamps].map((l) => ({ ...l, d: Math.abs(l.y - y0), c: l.neon ? l.c.map((v) => v * (this.neon ?? 1)) : l.c.map((v) => v * (1 - 0.6 * this.dawn)) })).filter((l) => l.d < 17).sort((a, b) => a.d - b.d).slice(0, 7);
    for (const m of this.level.magnets) if (s.magnetState(m) && near(m.y, 14)) lamps.push({ x: s.magPos(m).x, y: m.y, z: 0.9, R: 6, c: m.gun ? [4, 0.4, 0.9] : [3, 1.3, 0.3], halo: 1.2 });
    
    if (this.dunlys?.length) lamps.splice(5, 0, ...this.dunlys.sort((a, b) => a.l - b.l).slice(0, 3)); // bare plass til ti lamper, så de nærmeste fjærene går foran de fjerneste lyktene
    if (this.spent > 0.02) { const L = this.spent; lamps.unshift({ x: this.klump.mid[0], y: this.klump.mid[1] + 0.15, z: -0.75, R: 6.5, c: [3.2 * L, 2.9 * L, 0.7 * L], halo: 0 }); } // lyset i magen treffer det som er rundt
    this.r.render({ sunDir: e.dir, sun: e.sun, amb: e.amb, ambLow: e.low, fog: e.fog, fogD: e.fogD, zenith: e.z, horizon: e.ho, clouds: e.cl, stars: e.st, disc: e.di, morning: e.di, lamps, look: this.klump.gaze, spring: [this.klump.mid[0], this.klump.mid[1], this.hot, this.klump.rip], post: [e.ex, 0.75, this.flash, 0.028], wind: s.feather ? [0.6, 0.4] : this.gust, particle: this.cut ? [e.pt[0], e.pt[1] * 0.25] : e.pt, particleCol: e.pc }, items, [geo, this.klump.geo], t, Math.max(dt, 0.0001));
  }

  // Pressa i verkstedet: hodene rister og blinker før de slår
  pressa(it, near, t) {
    const s = this.sim; if (!near(35, 16)) return;
    for (const q of s.stansere) {
      const m = q.motion, u = (((s.t / m.period + m.phase) % 1) + 1) % 1 * m.period, a = m.period - 1.15, varsel = clamp((u - a + 0.55) / 0.55, 0, 1) * (u < a ? 1 : 0), ned = u >= a && u < a + 0.55, y = q.bb0 + q.pose.y, x = m.c[0];
      s.place(q, s.t); it('stansehode', mat(x + Math.sin(t * 80) * 0.018 * varsel, y, 0)); const on = ned || (varsel > 0 && Math.sin(t * 34) > 0); it('stanselys', mat(x, 36.75, 0.42), on ? [1, 0.16, 0.08, 1] : [0.25, 0.9, 0.4, 1], [on ? 3 : 0.5, 0, 0, 1]);
      if (ned && !q.slo) { const d = Math.hypot(x - s.cx, 34 - s.cy); if (d < 13 && this.mode !== 'pause') { this.snd.stans(1 - d / 13); this.shake = Math.max(this.shake, 0.22 * (1 - d / 13)); for (const r of [-1, 1]) this.burst(5, x + r * 0.85, 33.5, { a: r > 0 ? 0.35 : 2.8, sp: 0.6, v: 2.6, life: 0.5, c: [0.5, 0.45, 0.4], s: 0.1, t: 4 }); } } q.slo = ned;
    }
    const b = s.shapes.find((q) => q.belte), [x0, , x1, y1] = b.bb, w = x1 - x0 - 0.5; for (let i = 0; i < 11; i++) it('medbringer', mat(x0 + 0.25 + ((((i / 11) * w + s.t * b.belte) % w) + w) % w, y1 + 0.005, 0));
  }

  // Luker, plater, knapper, vifter og portaler
  devices(it, near, dt) {
    const s = this.sim, t = this.time, e = (r) => 1 - Math.exp(-dt * r);
    for (const g of s.shapes) {
      if (g.knapp === undefined && g.takt === undefined && !g.rist && !g.smell && !g.felle) continue; const v = s.passed.has(g.id) && g.rist && !s.easy ? 0 : g.off ? 0 : 1; g.k = (g.k ?? v) + (v - (g.k ?? v)) * e(g.smell && !v ? 34 : g.takt === undefined ? 9 : 20); const b = g.bb, [x, y] = g.pivot; if (y > this.cam.y + 15 || b[3] < this.cam.y - 15) continue;
      if (g.mat === 'gummi') continue; const k = g.k, h = b[3] - b[1], w = b[2] - b[0];
      if (g.felle) { const n = (s.knak[g.id] || 0) / 0.5, r = n * 0.05; if (k > 0.985) it('dev' + g.id, mat(x + Math.sin(t * 71) * r, y - 0.09 * n, 0, Math.sin(t * 53) * r * 0.4, 1)); else for (const sd of [-1, 1]) { const a = -sd * 1.45 * (1 - k); it('dev' + g.id, mat(x + sd * (w / 2 - (Math.cos(a) * w) / 4), y - Math.abs(Math.sin(a) * w) / 4, 0, -a, 0.5, 1, 1)); } }
      else if (g.look === 'sjalusi') it('dev' + g.id, mat(x, y + h * (1 - k) * 0.97, 0, 0, 1, Math.max(0.03, k), 1));
      else if (g.look === 'luke') for (const sd of [-1, 1]) { const q = Math.max(0.035, k) / 2; it('dev' + g.id, mat(x + sd * (w / 2) * (1 - q), y, 0, 0, q, 1, 1)); }
      else if (g.takt !== undefined) { const far = g.look === 'plate' ? 1.72 : 3.2, o = 1 - k; it('dev' + g.id, mat(x, y, -far * o, 0, 1 - 0.04 * o, 1, 1), [...mix([1, 1, 1], g.look === 'plate' ? [0.34, 0.36, 0.42] : [0.6, 0.62, 0.72], o), 1]); }
      else if (k > 0.02) it('dev' + g.id, mat(x, y, 0, 0, 1, k, 1));
    }
    for (const b of s.buttons) {
      if (b.opp && near(b.y, 14)) for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1, c = hex(b.farge); it('merke', mat(b.x, b.y + b.opp * (0.35 + u * 1.7), 0.1, (b.opp * Math.PI) / 2, 0.75), [...c, 1], [1.3, 0, 0, Math.sin(u * Math.PI) * (s.oppned === (b.opp > 0) ? 0.25 : 0.95)]); }
      if (b.tak && near(b.y, 14)) { b.p = (b.p || 0) + ((s.lit[b.id] > 0 ? 1 : 0) - (b.p || 0)) * e(22); it('knapp' + b.id, mat(b.x, b.y + 0.22 + 0.13 * b.p, -0.35, 0, 1, -1, 1), [1, 1, 1, 1], [0.12 + 0.7 * b.p, 0, 0, 1]); }
      const lit = s.lit[b.id] > 0, c = hex(b.farge); b.p = (b.p || 0) + ((lit ? 1 : 0) - (b.p || 0)) * e(22); b.f = clamp((b.f || 0) + dt * (lit ? 2.6 : -4), 0, 1);
      if (near(b.y, 14) && !b.tak) it('knapp' + b.id, mat(b.x, b.y - 0.22 - 0.13 * b.p, -0.35), [1, 1, 1, 1], [0.12 + 0.7 * b.p + (lit ? 0 : 0.1 * Math.sin(t * 3)), 0, 0, 1]);
      b.lys.forEach(([x, y], i) => { if (!near(y, 14)) return; const on = b.f * b.lys.length > i; it('prikk', mat(x, y, b.z + 0.05, 0, on ? 0.085 : 0.055), on ? [...c, 1] : [0.12, 0.13, 0.14, 1], [on ? 1.6 : 0, 0, 0, 1]); });
    }
    this.level.fans.forEach((v, i) => {
      const on = v.knapp === undefined || s.lit[v.knapp] > 0; v.sp = (v.sp || 0) + ((on ? 1 : 0) - (v.sp || 0)) * e(2); v.a = (v.a || 0) + dt * 17 * v.sp;
      if (!v.varm && near(v.y, 14)) it('rotor', mat(v.x, v.y + 0.3, -0.4, 0, v.w / 2, 1, 0.7, v.a)); if (dt > 0 && v.sp > 0.3 && this.cam.y > v.y - 12 && this.cam.y < v.y1 + 12 && Math.random() < dt * 26) { const y = v.y + Math.random() * (v.y1 - v.y) * 0.8; this.r.emit({ x: v.x + (Math.random() - 0.5) * v.w, y, vx: 0, vy: 6 + Math.random() * 3, vz: 0, life: 0.9, c: v.varm ? [1.6, 1.0, 0.45] : [0.75, 0.95, 1.05], s: 0.018, t: 1 }); }
    });
    for (const q of s.portals) {
      const a = s.portalAngle(q); q.va = (q.va ?? a) + (a - (q.va ?? a)) * e(9); if (!near(q.y, 15)) continue; q.puls = Math.max(0, (q.puls || 0) - dt * 2.2); const c = q.id % 2 ? [0.62, 0.38, 1] : [0.2, 1, 0.72], z = 0.05, r = q.va - Math.PI / 2, w = 0.84 * (1 + 0.12 * q.puls), nx = Math.cos(q.va), ny = Math.sin(q.va), X = q.x + nx * 0.05, Y = q.y + ny * 0.05;
      if (q.knapp !== undefined) it('munning', mat(q.x, q.y, 0, q.va)); const flat = (rot, k, sy) => { const m = mat(0, 0, 0, rot, k), R = Math.cos(r), S = Math.sin(r); const f = (u, v2) => [u * R - v2 * sy * S, u * S + v2 * sy * R]; const p1 = f(m[0], m[1]), p2 = f(m[4], m[5]); return [p1[0], p1[1], 0, 0, p2[0], p2[1], 0, 0, 0, 0, 1, 0, X, Y, z + 0.36, 1]; };
      it('virvelbunn', flat(0, w, 0.34), [...c.map((v) => v * 0.12), 1], [0.1, 0, 0, 1]); it('virvel', flat(t * 3.4, w, 0.34), [...c, 1], [1.1 + 2 * q.puls, 0, 0, 1]); it('virvelring', flat(0, w, 0.34), [...c, 1], [0.7 + 2 * q.puls, 0, 0, 1]);
      if (dt > 0 && Math.random() < dt * 9) { const u = (Math.random() - 0.5) * 1.4; this.r.emit({ x: X + ny * u + nx * 0.9, y: Y - nx * u + ny * 0.9, vx: -nx * 1.4, vy: -ny * 1.4, vz: 0, life: 0.6, c: c.map((v) => v * 1.6), s: 0.03, t: 5 }); }
    }
  }

  // Nettet: åpningene er så brede som halve deg. Er du hel, trekker knutene seg sammen og gløder. Er du halv, slipper de deg
  nett(it, near, t, dt) {
    const s = this.sim, g = s.shapes.filter((q) => q.rist).sort((p, q) => Math.abs(p.bb[1] - s.cy) - Math.abs(q.bb[1] - s.cy))[0]; if (!g || !near(g.bb[1], 13)) return; const k = g.k ?? 1; if (k < 0.03) return;
    const b = (this.nettB = (this.nettB ?? 0) + ((s.half ? 1 : 0) - (this.nettB ?? 0)) * (1 - Math.exp(-dt * 9))), y = (g.bb[1] + g.bb[3]) / 2, X = 9.7;
    for (let i = -24; i < 5; i++) { const x = X + 0.47 + i * 0.94; if (Math.abs(x) > 13 || !s.shapes.some((q) => q.rist && Math.abs(q.bb[1] - g.bb[1]) < 0.1 && x > q.bb[0] && x < q.bb[2])) continue; const d = Math.hypot(x - s.cx, y - s.cy), n = clamp(1.6 - d / 2.4, 0, 1), rod = n * (1 - b), z = k * (1 + 0.55 * rod - 0.18 * b) * (1 + 0.05 * rod * Math.sin(t * 30 + i)); it('knute', mat(x + (rod ? (s.cx - x) * 0.05 * rod : 0), y, 0.08, 0.06 * Math.sin(i * 7), z, z * (1 + 0.15 * rod), z), [...mix(mix([0.95, 0.88, 0.74], [1, 0.2, 0.1], rod), [0.55, 1, 0.62], b * (0.25 + 0.75 * n)), 1], [0.02 + 0.7 * rod + 0.4 * b * n, 0, 0, 1]); }
  }
  // Det som mangler når du er halv: omrisset av hele deg, og en strøm fra den du la igjen
  savn(it, dt) {
    const m = this.mangler, s = this.sim; if (!m) return; m.t += dt; if (m.t > 1 || !s.half) { this.mangler = null; return; }
    const [x, y] = this.klump.mid, u = m.t, r = 0.62 + 0.1 * Math.sin(Math.min(1, u * 3) * Math.PI) - 0.25 * clamp((u - 0.7) / 0.3, 0, 1), a = 1 - u ** 3; for (let i = 0; i < 16; i++) { const w = (i / 16) * 6.2832 + u * 1.4; it('prikk', mat(x + Math.cos(w) * r, y + Math.sin(w) * r, 0.5, w, 0.07 * a, 0.028, 0.02), [0.62, 0.85, 0.2, 1], [0.9, 0, 0, 1]); }
    const H = s.half, l = Math.hypot(H.x - x, H.y - y), n = Math.min(26, Math.ceil(l * 2)); for (let i = 1; i < n; i++) { const k = i / n, f = Math.max(0, 1 - Math.abs(((k + u * 2.4) % 1) - 0.5) * 3.4), z = (0.03 + 0.06 * f) * a; it('prikk', mat(x + (H.x - x) * k, y + (H.y - y) * k, 0.45, 0, z, z, z), [0.75, 1, 0.45, 1], [0.4 + f, 0, 0, 1]); }
  }
  // Tankeboblen: halve deg som sover, og tasten som henter den
  boble() { const b = $('boble'); this.bob = { t: 0 }; b.classList.remove('vis'); void b.offsetWidth; b.classList.add('vis'); }
  toast(s) { const b = $('beskjed'); b.textContent = s; b.classList.remove('vis'); void b.offsetWidth; b.classList.add('vis'); }
  rumle(k, ms) { try { navigator.getGamepads?.()[0]?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.7 }); } catch { /* ikke støttet */ } }
  pek(dt) {
    const b = this.bob; if (b) { b.t += dt; const p = this.r.project(this.klump.mid[0], this.klump.mid[1] + 0.75), e = $('boble'); e.style.left = `${p[0] * 100}%`; e.style.top = `${p[1] * 100}%`; if (b.t > 1.7) this.bob = null; }
  }
  // Hold R i Lame: tilbake til der området begynte, med alt du har funnet
  igjen(dt) {
    const on = this.mode === 'spill' && this.keys.has('KeyR'), h = $('holdr'); if (on && !this.opt.easy) { this.keys.delete('KeyR'); this.toast('Only big babies get to go back'); return; }
    this.hold = on ? this.hold + dt : 0; h.classList.toggle('vis', on); if (on) h.style.setProperty('--k', Math.min(1, this.hold / 0.8)); if (this.hold < 0.8) return;
    this.keys.delete('KeyR'); this.hold = 0; const s = this.sim, c = this.stats.check || this.level.start; s.reset(c.x, c.y + 0.1); this.klump.reset(); this.restY = c.y; this.flash = 0.2; this.lift = null; this.snd.portal(0.3); this.ring({ x: c.x, y: c.y, nx: 0, ny: 1 }, 1.4); this.save();
  }
  // Oversikten i pausemenyen: hvor langt du er kommet, og hvilke fjærer du har
  // Du stanget i nettet som hel: si hva som skal til, litt tydeligere for hver gang
  nettet() { if (this.sim.half || this.time - (this.nettT ?? -99) < 6) return; this.nettT = this.time; const n = (this.nettN = (this.nettN || 0) + 1); this.nar.once('nett', 'The gaps are too narrow for all of you.', 1); }

  // Regner det, kommer paraplyen fram. Den må lukkes når du slynger deg, reiser i rør eller henger under noe
  umbrella() {
    const s = this.sim; const nett = s.shapes.filter((q) => q.rist).sort((p, q) => Math.abs(p.bb[1] - s.cy) - Math.abs(q.bb[1] - s.cy))[0]; if (nett && !nett.off && ((s.grip?.kind === 'surf' && s.shapes[s.grip.shape] === nett && s.n[1] < 0) || (!s.grip && nett.bb[1] - s.p.y > 0 && nett.bb[1] - s.p.y < 0.36))) this.nettet();
    if (s.p.sail && this.playing && Math.random() < 0.3) { const sd = Math.random() < 0.5 ? -1 : 1, q = this.klump.cupAt(sd * (0.75 + Math.random() * 0.2), 0.5, 0.1); this.r.emit({ x: q[0], y: q[1], vx: sd * 0.7 + s.p.vx * 0.4, vy: 2.2 + Math.random() * 1.4 + Math.max(0, s.p.vy), vz: 0, life: 0.45, c: [0.8, 0.92, 0.9], s: 0.013, t: 1 }); } // lufta som siver ut under kanten
    const e = envAt(this.cam.y, 0).pt; this.regn = e[0] === 1 && !s.feather && !s.done ? e[1] : 0;
    const K = this.klump, free = !s.sling && !s.pipe && !s.feather && !(s.grip?.kind === 'surf' && s.n[1] < 0.35), wet = this.regn > (K.wet ? 0.05 : 0.25); if (wet && !K.wet) this.nar.once('paraply', 'Birds do not use umbrellas. But then, they never asked.'); K.wet = wet;
    const on = wet && free; if (on !== !!K.skjerm) { K.skjerm = on; this.snd.skjerm(on); }
  }

  // Nedtellingen: et tynt neonrør rundt deg som brenner ned som en lunte. Når gnisten er framme, slipper du
  beads(it, dt) {
    const s = this.sim, left = s.left(), B = (this.bead ||= { k: 0, n: 12, left: 1 }), on = left !== null && left < 0.9;
    if (on && B.k < 0.02) B.n = 12; B.k += ((on ? 1 : 0) - B.k) * Math.min(1, dt * (on ? 9 : 12)); if (B.k < 0.02) return; if (on) B.left = left;
    const cu = Math.min(1, this.klump.cup), x0 = this.klump.mid[0], y0 = this.klump.mid[1] + 0.3 * cu, hot = clamp(1.25 - B.left * 1.7, 0, 1), rad = 0.8 + 0.36 * cu + 0.12 * (1 - B.k) - 0.03 * hot * Math.sin(this.time * 26), col = mix(mix([0.45, 0.85, 0.3], [1, 0.6, 0.12], clamp(hot * 2, 0, 1)), [1, 0.14, 0.1], clamp(hot * 2 - 1, 0, 1)), M = 64, L = (B.left / 0.9) * M, z = 0.7 + this.z, w = (0.013 + 0.007 * hot) * B.k, at = (q) => { const a = Math.PI / 2 + (q / M) * 6.2832; return [x0 + Math.cos(a) * rad, y0 + Math.sin(a) * rad, a]; };
    for (let i = 0; i < L; i++) { const [x, y, a] = at(Math.min(i + 0.5, L)); it('prikk', mat(x, y, z, a + Math.PI / 2, ((rad * 6.2832) / M) * 0.62, w, w), [...col, 1], [0.1 + 0.9 * hot, 0, 0, 1]); }
    const [x, y, a] = at(L), g = (0.034 + 0.016 * hot + 0.008 * Math.sin(this.time * 41)) * B.k; it('prikk', mat(x, y, z, 0, g, g, g), [1, 0.92, 0.7, 1], [1.6, 0, 0, 1]); if (on && Math.random() < dt * (8 + 22 * hot)) this.burst(1, x, y, { a: a - 1.6, sp: 1.6, v: 1.3, life: 0.35, c: [3, 1.7, 0.6], s: 0.018, t: 5 });
    const n = Math.ceil((B.left / 0.9) * 12); if (on && n < B.n) { if (n < 5) this.snd.tikk(1 - n / 5); if (n < 3) this.klump.hit(2.5, 0, 1); } if (on) B.n = n;
  }

  // Små tegn til dem som ser etter: damp, røyk, gnister, gjøk og snorking
  hints(it, near, dt) {
    const s = this.sim, t = this.time, on = s.onSecret, chance = (r) => dt > 0 && Math.random() < dt * r;
    if (on === 'vask' && chance(5)) this.burst(1, -14.6 + (Math.random() - 0.5) * 1.4, 1.95, { a: 1.57, sp: 0.6, v: 0.8, life: 1.1, c: [0.35, 0.4, 0.45], s: 0.1, t: 4 });
    for (const [x, y] of [[-3.6, 71.1], [6.2, 77.4]]) if (near(y) && chance(2.5)) this.burst(1, x, y, { a: 1.57, sp: 0.5, v: 1.3, life: 1.7, c: [0.3, 0.33, 0.38], s: 0.2, t: 4 });
    for (const [x, y] of [[-9.7, Y(89.7)], [10.5, Y(87.1)], [-10.6, Y(101.7)]]) if (near(y) && chance(0.12)) this.burst(3, x, y, { v: 2, life: 0.3, c: [1.5, 2.4, 4], s: 0.016, t: 3 });
    for (const q of this.level.launchers) if (near(q.y)) {
      const ph = s.t % q.period, k = ph < 1.1 ? Math.min(1, ph / 0.08, (1.1 - ph) / 0.3) : 0, n = Math.floor(s.t / q.period); if (n !== q.was) { if (q.was !== undefined && dt > 0 && Math.abs(q.y - s.cy) < 7) this.snd.cuckoo(); q.was = n; }
      if (k > 0) this.bird(it, q.x, q.y - 0.55, 0.45 + k * 0.6, -1, null, 1.1);
    }
    const f = this.level.secrets.find((q) => q.bird), ride = s.pipe?.id === f.id; let b = this.taxi ||= { x: f.pts[0][0], y: Y(108.4), away: 0 };
    if (ride) { b.x = s.p.x; b.y = s.p.y + 0.35; b.away = 9; b.dir = s.p.vx > 0 ? 1 : -1; } else if (b.away > 0) { b.away -= dt; b.x += dt * 5; b.y += dt * 3; if (b.away <= 0) { b.x = f.pts[0][0]; b.y = Y(108.4); } }
    if (near(b.y)) this.bird(it, b.x, b.y, -0.25, b.away > 0 ? b.dir : 1, b.away > 0 ? t * 15 : null, b.k = (b.k ?? 1.2) + ((b.away > 0 ? 2.1 : 1.2) - (b.k ?? 1.2)) * 0.12);
  }

  // Ledningene følger isolatorene når du henger i dem
  wires(geo, near) {
    const q = [0, 0]; geo.glow = 0;
    for (const w of this.level.wires) {
      const pts = w.map((n) => (Array.isArray(n) ? n : [...this.sim.pegPos(n, this.sim.t, q)])); if (!pts.some((p) => near(p[1], 11))) continue;
      const line = []; pts.forEach((a, i) => { const b = pts[i + 1]; if (!b) { line.push([a[0], a[1], -0.05]); return; } for (let k = 0; k < 9; k++) { const t = k / 9; line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - t * (1 - t) * 1.1, -0.05]); } });
      geo.tube(line, 0.026, C.svart, 0, { sides: 5, caps: false });
    }
  }

  bird(it, x, y, z, dir, flap, k = 1, wing = null) {
    const unge = wing !== null, dy = flap === null ? 0 : -0.02; tegnFugl(it, { unge, x, y: y + dy, z, yaw: dir > 0 ? -0.42 : -2.72, pitch: flap === null ? 0.36 : 0.12, slag: flap, hode: flap === null ? blikk(this.time, Math.round(x * 3) + (unge ? 5 : 0)) : [0, 0], penner: wing ?? 1, k: 1.15 * k });
  }

  perf(dt) { this.ft = (this.ft ?? 0.016) * 0.97 + dt * 0.03; this.pt = (this.pt || 0) + dt; if (this.pt > 3 && this.ft > 0.0215 && this.r.scale > 0.5 && !document.hidden) { this.r.scale *= 0.82; this.pt = 0; } }
}

Object.defineProperties(Game.prototype, { ...Object.getOwnPropertyDescriptors(film), ...Object.getOwnPropertyDescriptors(oppe), ...Object.getOwnPropertyDescriptors(fisk), ...Object.getOwnPropertyDescriptors(snor), ...Object.getOwnPropertyDescriptors(klipp), ...Object.getOwnPropertyDescriptors(laer) });

// --- Oppstart ---------------------------------------------------------------------------
function makeAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1024); let px = 8, py = 8; const seen = new Map();
  const text = (str, font = 'Caveat Brush') => {
    if (seen.has(str)) return seen.get(str);
    x.font = `64px "${font}", "Comic Neue", sans-serif`; const w = Math.ceil(x.measureText(str).width) + 16; if (px + w > 2040) { px = 8; py += 92; }
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(str, px + 8, py + 42);
    // slitt maling
    x.globalCompositeOperation = 'multiply'; for (let i = 0; i < w * 0.5; i++) { const g = 90 + Math.random() * 120; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(px + Math.random() * w, py + Math.random() * 84, 1 + Math.random() * 5, 1 + Math.random() * 2); } x.globalCompositeOperation = 'source-over';
    const e = { u0: px / 2048, u1: (px + w) / 2048, v0: py / 1024, v1: (py + 84) / 1024, aspect: w / 84 }; seen.set(str, e); px += w + 8; return e;
  };
  return { canvas: c, text };
}

async function boot() {
  const canvas = $('spill');
  let r; try { r = await Renderer.create(canvas); } catch (e) { console.error(e); document.body.dataset.mode = 'feil'; return; }
  try { await Promise.race([Promise.all([document.fonts.load('64px "Caveat Brush"', 'æøå'), document.fonts.load('600 20px "Familjen Grotesk"', 'æøå')]), new Promise((q) => setTimeout(q, 2500))]); } catch { /* reservefont */ }
  const level = buildLevel(), atlas = makeAtlas(), scene = buildScene(level, atlas.text);
  r.init(scene, atlas.canvas);
  r.d.lost.then((i) => { if (i.reason !== 'destroyed') { g.save(); location.reload(); } });
  const g = (window.fjaer = new Game(r, level, scene));
  // Berøring: dra til venstre på skjermen for å styre, hold til høyre for å lade
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return; e.preventDefault(); if (g.mode === 'tittel') return;
    if (e.clientX < innerWidth / 2) g.touch.move = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; else { g.touch.jump = e.pointerId + 1; g.tap = true; }
  });
  addEventListener('pointermove', (e) => { const m = g.touch.move; if (m?.id === e.pointerId) { m.dx = clamp(e.clientX - m.x, -40, 40); m.dy = clamp(e.clientY - m.y, -60, 60); m.x = e.clientX - m.dx; m.y = e.clientY - m.dy; } });
  const up = (e) => { if (g.touch.move?.id === e.pointerId) g.touch.move = null; if (g.touch.jump === e.pointerId + 1) g.touch.jump = 0; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const BRUK = new Set(['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyR']);
  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  // Bare Enter, eller et trykk på knappen nede til høyre, hopper over en film
  const hopp = () => { if (g.mode === 'intro' && g.cut.t > 0.4) g.skipIntro(); else if (g.mode === 'slukt') g.skipGap(); };
  $('hopp-over').onclick = hopp;
  // Menyene: opp og ned bytter rad, venstre og høyre velger på raden. Enter på et valg starter eller fortsetter
  const synlig = (el) => !el.hidden && el.offsetParent !== null;
  const menytast = (e) => {
    const S = { tittel: $('tittel'), pause: $('pause') }[g.mode]; if (!S || e.metaKey || e.ctrlKey || e.altKey) return false;
    const rader = [...S.querySelectorAll('.valg, input[type=range], input[type=checkbox], .rad')]; if (g.mode === 'tittel' && synlig($('fullt0'))) rader.unshift($('fullt0'));
    const el = document.activeElement, i = rader.findIndex((r) => r.contains(el)), rad = rader[i], y = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code] || 0, x = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code] || 0;
    if (y) { const n = rader[i < 0 ? rader.length - 1 : clamp(i + y, 0, rader.length - 1)]; if (n !== rad) { (n.matches('input, button') ? n : n.querySelector('input:checked') || [...n.querySelectorAll('button')].find(synlig)).focus({ preventScroll: true }); g.snd.streif(); } return true; }
    if (x && rad) {
      if (rad.type === 'range') { if (e.code.startsWith('Arrow')) return false; if (x > 0) rad.stepUp(); else rad.stepDown(); rad.dispatchEvent(new Event('input')); return true; }
      if (rad.type === 'checkbox') { if (rad.checked !== x > 0) rad.click(); return true; }
      const L = [...rad.querySelectorAll('input, button')].filter((q) => q.type === 'radio' || synlig(q)), n = L[L.indexOf(el) + x]; if (n) { n.focus({ preventScroll: true }); if (n.type === 'radio') n.click(); else g.snd.streif(); }
      return true;
    }
    if (x) return true;
    if (e.code === 'Enter' && !e.repeat && (el === document.body || el?.matches('input'))) { $(g.mode === 'tittel' ? 'start' : 'fortsett').click(); return true; }
    return false;
  };
  addEventListener('keydown', (e) => {
    if (['intro', 'slukt'].includes(g.mode)) { e.preventDefault(); if (e.code === 'Enter' && !e.repeat) hopp(); return; }
    if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.code === 'KeyF') { full(); return; } if (e.code === 'KeyM') { g.stum = !g.stum; g.snd.setVol(g.stum ? 0 : g.opt.vol); g.toast(g.stum ? 'Sound off' : 'Sound on'); return; } if (e.code === 'KeyH' && g.mode === 'spill') { g.nar.hint(g); return; } }
    if (e.key === 'Escape' || (e.code === 'KeyP' && !e.repeat)) { if (g.mode === 'pause') resume(); else g.pause(); return; }
    if (menytast(e)) { e.preventDefault(); return; } if (!BRUK.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (g.mode === 'pause' || g.mode === 'slutt' || g.mode === 'feil') return; // menyene bruker tastene selv
    if (g.mode === 'tittel') return;
    e.preventDefault(); g.keys.add(e.code); if (e.code === 'Space' && !e.repeat) g.tap = true; if (['KeyE', 'ShiftLeft', 'ShiftRight'].includes(e.code) && !e.repeat) g.tapE = true;
  });
  addEventListener('keyup', (e) => g.keys.delete(e.code));
  addEventListener('blur', () => { g.calm(); if (g.mode === 'spill') g.pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { g.save(); g.pause(); } }); addEventListener('pagehide', () => g.save());

  const del = $('dele'); del.addEventListener('pointerdown', (e) => { e.preventDefault(); g.touch.del = true; g.tapE = true; }); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) del.addEventListener(q, () => { g.touch.del = false; });
  const resume = () => { g.calm(); g.mode = g.back || 'spill'; g.playing = true; g.snd.pause(false); g.snd.klikk([392, 587], 0.06); document.body.dataset.mode = g.mode; document.activeElement?.blur(); };
  const go = () => { $('start').classList.add('hopp'); g.begin(); document.activeElement?.blur(); };
  const h = meter(g.sim.cy); if (g.stats.time > 5) { $('start').textContent = `Continue at ${h} m`; $('nytt').hidden = false; $('hvor').textContent = `${ZONES.findLast((z) => g.sim.cy > z.y).name} · ${g.sim.got.size} of ${level.dun.length} feathers · ${tid(g.stats.time)}`; } if (g.wins) $('under').textContent = `You have flown ${g.wins === 1 ? 'once' : g.wins + ' times'}. Record: ${['lett', 'hard'].filter((k) => g.record[k]).map((k) => `${tid(g.record[k])} (${k === 'lett' ? 'Lame' : 'Hardcore'})`).join(', ')}.`;
  $('start').onclick = go; $('nytt').onclick = () => { g.restart(); go(); }; $('meny').onclick = () => g.pause(); $('fortsett').onclick = resume;
  let sure = 0; $('omstart').onclick = (e) => { if (!sure) { sure = 1; e.target.textContent = 'Sure? Everything is lost'; setTimeout(() => { sure = 0; e.target.textContent = 'Restart from the bottom'; }, 3000); return; } g.restart(); g.back = 'spill'; resume(); g.intro(); };
  $('igjen').onclick = () => { g.restart(); g.mode = 'spill'; document.body.dataset.mode = 'spill'; g.playing = true; g.nar.say('Again, then. This time you know who you are climbing to.'); };
  const bind = (id, k, get, put) => { const el = $(id); put(el, g.opt[k]); el.oninput = () => { g.opt[k] = get(el); g.applyOpt(); g.save(); }; }, num = [(e) => +e.value, (e, v) => { e.value = v; }], chk = [(e) => e.checked, (e, v) => { e.checked = v; }], str = [(e) => e.value, (e, v) => { e.value = v; }];
  bind('vol', 'vol', ...num); bind('mus', 'music', ...num); bind('fort', 'voice', ...chk); bind('rist', 'shake', ...chk); bind('tidt', 'timer', ...chk); $('fullt').onclick = () => { full(); $('fortsett').focus(); }; $('fullt0').onclick = () => { full(); $('start').focus(); }; // så Enter fortsatt starter
  const visFull = () => { const paa = !!document.fullscreenElement; $('fullt').textContent = $('fullt0').lastElementChild.textContent = paa ? 'Exit fullscreen' : 'Fullscreen'; };
  $('fullt').hidden = $('fullt0').hidden = !document.fullscreenEnabled; document.addEventListener('fullscreenchange', visFull); visFull();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && !store.get().opt) { g.opt.shake = false; $('rist').checked = false; }
  // Opplæringen kan skrus av og på fra forsida og fra pausen. Skrur du den på igjen, begynner den forfra
  const tut = (e) => { g.opt.tut = e.target.id === 'tutav' ? false : e.target.checked; g.opt.tutValgt = true; g.bryter(); if (g.opt.tut) g.glemLaer(); g.save(); };
  g.bryter(); $('tut2').onchange = tut; for (const q of ['tut', 'tutav']) $(q).onchange = (e) => { tut(e); paa(); g.snd.valg(q === 'tut' ? 'paa' : 'av'); };
  // Alt i menyene svarer med lyd. Før du har rørt noe, har ikke nettleseren lov til å spille
  const paa = () => { if (!g.snd.on) { g.snd.start(); g.applyOpt(); } };
  for (const e of document.querySelectorAll('input[type=checkbox]')) e.addEventListener('change', () => { paa(); g.snd.valg(e.checked ? 'paa' : 'av'); });
  for (const e of document.querySelectorAll('input[type=range]')) e.addEventListener('input', () => { paa(); g.snd.skyv(+e.value); });
  for (const e of document.querySelectorAll('.stor, .liten, .valg label, .bryter')) e.addEventListener('pointerenter', () => g.snd.streif());
  for (const e of document.querySelectorAll('.stor, .liten')) e.addEventListener('click', () => { paa(); if (e.classList.contains('stor')) g.snd.trykk(); else g.snd.klikk([392, 330], 0.07); });
  // Hardcore og Lame står både på forsida og i pausen, og følger hverandre
  const HJELP = { hard: 'Miss a jump and you fall. Sometimes all the way down.', lett: 'Floors close behind you. Nobody is impressed.', tut: 'Shows each move the first time you need it.', tutav: '← → roll, Space jump, E split in two. Off you go.' };
  const hjelp = (id) => { const h = $('hjelp'); if (h.textContent === HJELP[id]) return; h.textContent = HJELP[id]; h.classList.remove('ny'); void h.offsetWidth; h.classList.add('ny'); };
  const vis = () => { const e = g.opt.easy; $('lett').checked = $('lett2').checked = e; $('hard').checked = $('hard2').checked = !e; hjelp(e ? 'lett' : 'hard'); };
  for (const id in HJELP) $(id).addEventListener('focus', () => hjelp(id));
  for (const q of ['lett', 'hard', 'lett2', 'hard2']) $(q).onchange = () => { g.setEasy(q.startsWith('lett')); paa(); g.snd.valg(q.slice(0, 4)); vis(); g.save(); }; vis();
  for (const e of document.querySelectorAll('input[type=range]')) { const f = () => e.style.setProperty('--f', `${e.value * 100}%`); e.addEventListener('input', f); f(); }
  document.body.dataset.mode = 'tittel'; $('start').focus({ preventScroll: true });
  const loop = (t) => { if (!g.frozen) g.tick(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
boot();
