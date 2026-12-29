// Klatreboten: utforsker banen (Go-Explore) og viser om, hvor og hvor lett den kan klatres.
//   node tools/klatrer.mjs soner [sekunder]   hver sone for seg, parallelt
//   node tools/klatrer.mjs soner 20 0,1,2,3,4,5 grad   treffprosent per grep med skjelven hånd
//   node tools/klatrer.mjs soner 20 0,1,2,3,4,5 slynge|rosa   uten slynge eller trampoliner: skal si STOPP der gåten krever dem
//   node tools/klatrer.mjs [sekunder]         hele veien i ett strekk, skriver tools/rute.json
import { Sim } from '../src/sim.js';
import { buildLevel } from '../src/level.js';
import { Y, INN } from '../src/hoyde.js';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';

const T = +process.argv[2] || 25, WORKERS = 10, LETT = process.argv.includes('lett');

const STARTS = [[-12, 0.4], [-5, 21], [4, 42.4], [-3, 66.8], [3.2, 87.4], [-5, 106.1], [-4.6, 127.7], [-1, 148.5], [-4, 169.7], [-4.5, 190.7], [4.6, 211.5], [3, 232.7]].map(([x, y]) => [x, Y(y)]);
const GOALS = [20.7, 42.1, 66.5, 87.1, 104.55, 127.6, 148.4, 169.6, 190.6, 211.4, 232.6, 999].map(Y);
// Sone 12 og oppover er gåterommene alene (12 = verkstedet, 13 = klokkeverket ...): fra golvet i rommet til taket
{ const R = Object.keys(INN), x0 = [6, 5, 3.4, -5, 9.3, 0, -4.7, -4, -6, 5.2, 3], h = (id) => INN[id][1], gulv = [42, Y(42), Y(87.4) - h('tak'), Y(87.4), Y(118), Y(148.2) - h('torden'), Y(169.4) - h('trekk'), Y(190.4) - h('boble'), Y(208.4), Y(211.2), Y(232.4)];
  R.forEach((id, i) => { STARTS.push([x0[i], gulv[i] + (id === 'himmel' ? 1.3 : 0.4)]); GOALS.push(gulv[i] + INN[id][1] + 0.15); });
  // Sone 23 og oppover er strekkene mellom: fra starten av et område til gåterommet, og fra gåterommet til neste område
  const inn = (z, i) => { STARTS.push(STARTS[z]); GOALS.push(gulv[i] + 0.15); }, ut = (x, i, z) => { STARTS.push([x, gulv[i] + INN[R[i]][1] + 0.4]); GOALS.push(GOALS[z]); };
  inn(1, 0); inn(3, 2); inn(5, 4); inn(6, 5); inn(7, 6); inn(8, 7); inn(9, 8); ut(4, 1, 2); ut(3.6, 3, 4); ut(0, 4, 5); ut(4.6, 9, 10); ut(3, 10, 11); }

// Delmålene i hvert gåterom, i rekkefølge. Boten får vite hva gåten går ut på, men må finne grepene selv
const tid = (id, f) => Object.assign(f, { tid: id }), lyser = (id) => tid(id, (s) => s.lit[id] > 0), holder = (id) => (s) => s.half && s.lit[id] > 0 && s.buttons.some((b) => b.id === id && Math.hypot(b.x - s.half.x, b.y - s.half.y) < 1.2), over = (h) => (s, b) => s.cy > b + h;
const DEL = {
  27: [(s) => s.grip && s.cy > Y(154.9), (s) => s.grip && s.half && s.half.y > Y(147) && s.cy > Y(156.5), (s) => s.half && s.cy > Y(161), (s) => s.grip && s.cy > Y(165.9)],
  33: [(s) => s.grip && s.cy > Y(221.6), ...[1, 2].map((n) => (s) => s.bilder.some((b) => b.id === 'nokkel' && b.stjerner.filter((i) => s.t - (s.tent[i] ?? -99) < b.tid).length >= n)), lyser('nokkel'), tid('nokkel', (s) => s.lit.nokkel > 0 && s.grip && s.cy > Y(227))],
  23: [(s) => s.cy > 33.4 && !!s.grip, (s) => s.cy > 33.4 && s.cy < 36.6 && s.cx < 0 && !!s.grip, (s) => s.cy > 33.4 && s.cx < -4.6 && !!s.grip, (s) => s.cy > 37.2 && !!s.grip],
  verk: [holder('p2'), (s, b) => s.paaMagnet() && s.cy > b + 4, lyser('q2'), over(12), (s, b) => s.paaMagnet() && s.cy > b + 14],
  klokke: [over(3.3), over(6.5), over(9.7), lyser('r3'), tid('r3', (s, b) => s.lit.r3 > 0 && s.cy > b + 12.9)],
  tak: [holder('d4'), (s, b) => s.p.vy < -20 || s.cy > b + 12],
  ledning: [holder('w5'), over(6.9), (s, b) => !s.half && s.cy > b + 6.7, lyser('v5'), tid('v5', (s, b) => s.lit.v5 > 0 && s.cy > b + 10)],
  himmel: [over(6), over(12.5), over(17)],
  torden: [lyser('f7'), ...[6.8, 13.2, 17].map((h) => tid('f7', (s, b) => s.lit.f7 > 0 && s.cy > b + h))],
  trekk: [(s, b) => s.half && s.half.y > b + 4, holder('g8'), (s, b) => s.lit.g8 > 0 && s.cy > b + 7, over(11.2)],
  boble: [(s) => !!s.half && !!s.bo, over(6.2), (s, b) => !s.half && s.cy > b + 6.2, holder('h9'), over(13.2), (s, b) => !s.half && s.cy > b + 13.2],
  nordlys: [(s) => s.oppned, over(9), holder('j1'), (s) => s.lit.j1 > 0 && s.cx < -4.9],
  stjerner: [2, 3, 4, 5].map((n) => (s) => s.bilder.some((b) => b.id === 'svane' && b.stjerner.filter((i) => s.t - (s.tent[i] ?? -99) < b.tid).length >= n)).concat([lyser('svane'), tid('svane', (s, b) => s.lit.svane > 0 && s.cy > b + 11.4)]),
  bane: [over(5), over(11), lyser('m2'), over(14)],
};
const ROM = Object.keys(INN);

function explore({ lett, uten, seed, secs, zone, grade, from, all }) {
  let r = seed * 7919 + 1;
  const rnd = () => { r = (Math.imul(r ^ (r >>> 15), 1 | r) + 0x6d2b79f5) | 0; let t = r ^ (r + Math.imul(r ^ (r >>> 7), 61 | r)); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const sim = new Sim(buildLevel()); sim.easy = lett || uten === 'slynge' || uten === 'rosa'; if (['slynge', 'rosa', 'ingen', 'halv', 'svev', 'takt'].includes(uten)) { sim.level.secrets.length = 0; sim.level.launchers.length = 0; } // gåtene prøves uten snarveier, hver sone for seg
  sim.noSling = uten === 'slynge'; sim.noHalf = uten === 'halv'; sim.noSail = uten === 'svev'; if (uten === 'takt') sim.beat = () => {}; if (uten === 'kran') { sim.magnets = sim.magnets.filter((m) => !m.kran); sim.shapes.find((q) => q.motion?.kind === 'gli' && q.mag !== undefined).off = true; } if (uten === 'rosa') for (const s of sim.shapes) if (s.mat === 'gummi') s.mat = 'blank';
  const cells = new Map(), del0 = DEL[ROM[zone - 12] || zone] || [], B0 = STARTS[zone][1] - 0.4 - (ROM[zone - 12] === 'himmel' ? 0.9 : 0); let trinn = 0, maks = 0;
  const opp = () => { while (trinn && del0[trinn - 1].tid && !(sim.lit[del0[trinn - 1].tid] > 0)) trinn--; while (trinn < del0.length && del0[trinn](sim, B0)) trinn++; maks = Math.max(maks, trinn); };
  const steps = (n) => { for (let i = 0; i < n; i++) { sim.step(); if (i % 6 === 0) opp(); } sim.events.length = 0; };
  // Tilstander å bygge videre fra: feste, rundt en snelle, eller klemt flat på en trampolin
  const kind = () => (sim.bo ? 'b' + sim.bo.id + Math.round(sim.bo.t) : sim.grip ? sim.grip.kind : sim.sling ? 'y' + Math.round(sim.sling.vin / 4) + Math.round(sim.sling.L) : sim.sq && !sim.sq.slam ? 'q' + Math.round(sim.sq.out / 2.5) + Math.sign(Math.round(sim.sq.vx / 2)) : '');
  const key = () => `${trinn}|${sim.cy > Y(127) && sim.cy < Y(148) ? Math.floor(sim.t % 4) : sim.cy > 33 && sim.cy < 36.6 ? Math.floor((sim.t % 2.7) * 2) : sim.cy > 27 && sim.cy <= 33 ? Math.floor((sim.t % 11) / 1.6) : ""},${Math.round(sim.cx / 0.9)},${Math.round(sim.cy / 0.9)},${kind()},${sim.half ? Math.round(sim.half.x) + ':' + Math.round(sim.half.y) : ''},${sim.takt},${sim.bilder.map((b) => b.stjerner.map((i) => +(sim.t - (sim.tent[i] ?? -99) < 9)).join('')).join('')},${sim.buttons.map((b) => (sim.lit[b.id] ? b.id + Math.round(b.hold < 100 ? sim.lit[b.id] : 0) : '')).join('')},${+sim.oppned}${sim.magnets.map((m) => (Math.abs(m.y - sim.cy) < 9 ? sim.magnetState(m) : '')).join('')}`;
  const energy = () => trinn * 14 + sim.cy + (sim.sq ? sim.sq.out ** 2 / 36 : sim.sling ? 4 + sim.sling.vin ** 2 / 90 : 3.5) + Object.keys(sim.tent).filter((i) => sim.t - sim.tent[i] < 9).length * 2 + (sim.half && sim.buttons.some((b) => sim.lit[b.id] && Math.abs(b.y - sim.cy) < 16) ? 5 : 0) + sim.buttons.reduce((a, b) => a + (b.hold > 1 && b.hold < 100 && sim.lit[b.id] > 0 ? 9 * (sim.lit[b.id] / b.hold) : 0), 0);
  const add = (from, act) => {
    const k = key();
    const c = cells.get(k);
    if (!c) { cells.set(k, { k, trinn, s: sim.save(), n: 0, y: sim.cy, x: sim.cx, e: energy(), from, act, t: kind()[0] }); return true; }
    return false;
  };
  if (from) sim.load(from); else { sim.reset(...STARTS[zone]); steps(240); trinn = 0; if (!sim.grip) throw new Error('startpunktet i sone ' + (zone + 1) + ' har ikke feste'); }
  const y0 = sim.cy;
  add(null, null);
  // Ett grep med de samme tastene som spilleren har: kryp, lad og vri, slipp, styr, luftsprett
  const inp = (x, y, jump) => { sim.input.x = x; sim.input.y = y; sim.input.jump = jump; };
  const del = () => { sim.input.del = true; steps(2); sim.input.del = false; steps(2); }, nearB = () => sim.buttons.some((b) => Math.hypot(b.x - sim.cx, b.y - sim.cy) < 0.8);
  const act = (a) => {
    const slynge = !!sim.sling; if (a.del && sim.grip && (sim.half ? a.del < 0.1 : nearB() || a.del < (sim.cy > Y(148) ? 0.12 : 0.02))) del();
    if (slynge) { inp(a.turn, 0, true); steps(a.turnT); inp(0, 0, true); steps(Math.max(1, a.charge * 1.3 + 35 - a.turnT)); inp(0, 0, false); let n = 0; while (sim.sling && n++ < 200) steps(1); }
    else if (sim.sq) { steps(3); inp(a.s1, 0, a.turn > 0); steps(8); inp(a.s1, 0, false); let n = 0; while (sim.sq && n++ < 60) steps(1); }
    else { inp(0, 0, false); if (a.wait) steps(a.wait); }
    const ride = () => { while (sim.pipe && sim.pipe.id !== 'takrenna') steps(6); };
    if (a.crawl && sim.grip) { inp(a.cx, a.cy, false); steps(a.crawl); inp(0, 0, false); steps(4); ride(); if (sim.done || (a.only && sim.grip)) return; }
    if (sim.grip) { inp(a.lean, 0, true); steps(2); inp(a.turn, 0, true); steps(Math.min(a.turnT, a.charge)); inp(0, 0, true); steps(Math.max(1, a.charge - a.turnT)); inp(0, 0, false); steps(6); }
    let t = 0;
    for (; t < 2400 && !sim.grip; t += 6) { sim.input.del = !!a.kall && t >= a.kall && t < a.kall + 6; ride(); if (sim.pipe) return; if ((sim.sling && a.hold > 20) || (sim.bo && t > a.bobT * 0.5 + 12)) return; if (sim.sq && !sim.sq.slam) return; const k = (a.kick && t >= a.kick && t < a.kick + a.hold) || (a.redd && !!sim.sq?.slam); inp(sim.bo && a.bob ? (t < a.bobT ? a.s1 : a.s2) : k && t < a.kick + 6 ? a.kx : a.svev && t > a.svev + a.svevT ? a.s3 : t < (a.kick || a.svev || 1e9) ? a.s1 : a.s2, sim.bo && a.bob ? (t < a.bobT ? a.b1 : a.b2) : k && t < a.kick + 6 ? a.ky : a.svev && t > a.svev && t < a.svev + a.svevL ? 1 : 0, k && !(sim.bo && a.bob)); steps(6); }
    sim.input.del = false;
    inp(0, 0, false); steps(20);
  };
  const tri = () => Math.floor(rnd() * 3) - 1;
  const rand = () => ({
    wait: rnd() < 0.2 ? Math.floor(rnd() * (rnd() < 0.3 ? 1100 : 500)) : 0, crawl: rnd() < 0.4 ? Math.floor(rnd() * 240) : 0, cx: tri(), cy: tri(), only: rnd() < 0.3,
    lean: tri(), turn: tri(), turnT: Math.floor(rnd() * 110), charge: Math.floor(rnd() * 150) + 3,
    s1: tri(), s2: tri(), kick: rnd() < 0.7 ? 20 + Math.floor(rnd() * 330) : 0, hold: rnd() < 0.5 ? 6 : 120, kx: tri(), ky: rnd() < 0.8 ? 1 : 0, redd: rnd() < 0.35,
    del: rnd() < 0.5 ? rnd() + 1e-6 : 0, kall: rnd() < 0.25 ? 6 + Math.floor(rnd() * 500) : 0, svev: rnd() < 0.4 ? 10 + Math.floor(rnd() * 400) : 0, svevT: Math.floor(rnd() * 700), svevL: 60 + Math.floor(rnd() * 1300), s3: tri(), bob: rnd() < 0.7, bobT: Math.floor(rnd() * 1100), b1: tri(), b2: tri(),
  });
  const end = Date.now() + secs * 1000;
  let tries = 0, done = null; const dun = new Set(), vei = new Set();
  while (Date.now() < end && (!done || all)) {
    let arr = [...cells.values()]; if (del0.length && rnd() < 0.6) { const M = Math.max(0, ...arr.map((c) => c.trinn)) - (rnd() < 0.3 ? 1 : 0), A = arr.filter((c) => c.trinn >= M); if (A.length) arr = A; }
    // turnering: høyt og lite prøvd
    let best = null;
    for (let i = 0; i < 6; i++) { const c = arr[Math.floor(rnd() * arr.length)]; const sc = c.e * 0.12 - Math.sqrt(c.n) * 0.35 + rnd() * 2; if (!best || sc > best.sc) best = { sc, c }; }
    const c = best.c;
    for (let i = 0; i < 24; i++) {
      c.n++; tries++;
      sim.load(c.s); trinn = c.trinn;
      const a = rand();
      act(a);
      for (const d of sim.got) dun.add(d); for (const d of sim.found) vei.add(d);
      if (sim.pipe || sim.slukt || (sim.cy < y0 - 4)) continue;
      if (sim.grip || sim.sling || sim.sq || sim.bo) add(c.k, a);
      if (sim.done || (sim.cy > GOALS[zone] && sim.grip && sim.t > 0.5)) { done = done || key(); if (!all) break; }
    }
  }
  // Hvor lett er hvert grep med skjelven hånd? Lokal finpuss, så støy på sikt og timing.
  let hard = null;
  if (grade && done) {
    hard = []; let c = cells.get(done); const route = [];
    while (c) { route.unshift(c); c = c.from && cells.get(c.from); }
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
    // menneskehånd: rundt 60 ms standardavvik på hvert tastetrykk
    const n = (v, k, q = 14) => Math.max(0, v + Math.round(gauss() * q * k));
    const jit = (a, k) => ({ ...a, wait: a.wait && n(a.wait, k, 16), crawl: a.crawl && Math.max(1, n(a.crawl, k)), turnT: n(a.turnT, k), charge: Math.max(2, n(a.charge, k)), kick: a.kick && Math.max(8, n(a.kick, k)) });
    for (let i = 1; i < route.length; i++) {
      const A = route[i - 1], B = route[i];
      const rate = (a, n) => { let ok = 0; for (let k = 0; k < n; k++) { sim.load(A.s); trinn = A.trinn; act(jit(a, 1)); if (!sim.pipe && (sim.grip || sim.sling || sim.sq) && Math.hypot(sim.cx - B.x, sim.cy - B.y) < 1.5) ok++; } return ok / n; };
      let best = B.act, br = rate(best, 24);
      for (let k = 0; k < 24; k++) { const a = jit(best, 2.2), q = rate(a, 24); if (q > br) { br = q; best = a; } }
      hard.push([A.x, A.y, B.x, B.y, rate(best, 80)]);
    }
  }
  return { maks, dun: [...dun], vei: [...vei], hard, cells: [...cells.values()], tries, done, zone, ms: secs * 1000 - (end - Date.now()) };
}

if (!isMainThread) parentPort.postMessage(explore(workerData));
else if (process.argv[2] === 'soner') {
  const secs = +process.argv[3] || 20, only = process.argv[4] ? process.argv[4].split(',').map(Number) : GOALS.map((_, i) => i);
  const n = Math.max(1, Math.floor(12 / only.length));
  const res = await Promise.all(only.flatMap((zone) => Array.from({ length: n }, (_, w) => new Promise((ok, no) => {
    const wk = new Worker(new URL(import.meta.url), { workerData: { lett: LETT, uten: process.argv[5], seed: zone * 50 + w + 1, secs, zone, grade: process.argv[5] === 'grad', all: process.argv[5] === 'dun' } });
    wk.on('message', ok); wk.on('error', no);
  }))));
  console.log('dunfjærer nådd:', [...new Set(res.flatMap((x) => x.dun))].sort((a, b) => a - b).join(' '));
  console.log('snarveier funnet:', [...new Set(res.flatMap((x) => x.vei))].join(' '));
  for (const x of res) {
    if (process.argv[5] === 'grad') { console.log(`sone ${x.zone + 1}: ` + (x.hard ? `snitt ${(100 * x.hard.reduce((a, h) => a + h[4], 0) / x.hard.length).toFixed(0)} %, forventet forsøk ${x.hard.reduce((a, h) => a + 1 / Math.max(0.01, h[4]), 0).toFixed(0)} | ` + x.hard.map((h) => `${h[2].toFixed(1)},${h[3].toFixed(0)}:${(h[4] * 100).toFixed(0)}`).join(' ') : 'ikke nådd')); continue; }
    const m = new Map(x.cells.map((c) => [c.k, c]));
    let c = x.done ? m.get(x.done) : x.cells.reduce((a, b) => (a.y > b.y ? a : b));
    const route = [];
    while (c) { route.unshift(c); c = c.from && m.get(c.from); }
    console.log(`sone ${x.zone + 1} ${x.done ? 'KLART' : 'STOPP'} ${(x.ms / 1000).toFixed(1)} s, ${x.tries} forsøk, delmål ${x.maks}: ` + route.map((q) => `${{ y: '⟳', q: '⤊' }[q.t] || ''}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' → '));
  }
} else {
  // Hele veien i ett strekk: hver sone starter i nøyaktig den tilstanden forrige endte i
  let from = null, n = 0;
  const route = [];
  for (let zone = 0; zone < GOALS.length; zone++) {
    const t0 = Date.now(), ws = [];
    const win = await new Promise((ok) => {
      let left = WORKERS;
      for (let w = 0; w < WORKERS; w++) { const wk = new Worker(new URL(import.meta.url), { workerData: { lett: LETT, seed: zone * 90 + w + 1, secs: T, zone, from } }); ws.push(wk); wk.on('message', (x) => { if (x.done) ok(x); else if (!--left) ok(null); }); }
    });
    ws.forEach((w) => w.terminate());
    if (!win) { console.log(`sone ${zone + 1}: STOPP`); process.exit(1); }
    const m = new Map(win.cells.map((c) => [c.k, c])), part = []; let c = m.get(win.done);
    from = c.s;
    while (c) { part.unshift(c); c = c.from && m.get(c.from); }
    route.push(...part); n += part.length - 1;
    console.log(`sone ${zone + 1}: klart på ${((Date.now() - t0) / 1000).toFixed(1)} s, ${part.length - 1} grep, endte på ${part.at(-1).y.toFixed(1)} m`);
  }
  fs.writeFileSync(new URL('./rute.json', import.meta.url), JSON.stringify(route));
  console.log(`Fra bakken til reiret i ${n} grep.`);
}
