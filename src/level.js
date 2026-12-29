import { hoyt } from './hoyt.js';
import { rom } from './rom.js';
import { Y } from './hoyde.js';
// Banen: tolv soner fra skraphaugen til reiret på månen. De seks øverste ligger i hoyt.js, og gåterommet midt i hver av dem i rom.js.
// Høydene her er fra den første tegningen. flytt() løfter alt til sin virkelige høyde (se hoyde.js).
// look = hvordan formen tegnes, mat = hvordan den oppfører seg.

export function buildLevel() {
  const shapes = [], pegs = [], magnets = [], winds = [], dun = [], pipes = [], lamps = [], props = [], gears = [], secrets = [], launchers = [], spools = [], buttons = [], fans = [], portals = [];

  const poly = (verts, mat, look, o = {}) => { const s = { verts, mat, look, ...o }; shapes.push(s); return s; };
  const box = (cx, top, w, h, mat, look, o = {}) => {
    const r = ((o.rot || 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), y = top - h / 2;
    return poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => [cx + a * c - b * s, y + a * s + b * c]), mat, look, o);
  };
  // Glatt kropp med gripbar topp: høye ting som ikke kan klatres utenpå.
  const block = (cx, top, w, h, look, cap = 'rust', o = {}) => {
    box(cx, top - 0.16, w, h - 0.16, 'blank', look, o);
    return box(cx, top, w + 0.12, 0.2, cap, 'list', o);
  };
  const ball = (x, y, r, mat, look, o = {}) => { const s = { x, y, r, mat, look, ...o }; shapes.push(s); return s; };
  const peg = (x, y, kind = 'spiker', o = {}) => { const g = { x, y, kind, ...o }; if (kind === 'rusten') g.life = o.life || 1.6; if (kind === 'ballong') { g.life = o.life || 2.3; g.lift = o.lift || 1.7; } pegs.push(g); return g; };
  const gear = (x, y, r, teeth, motion, o = {}) => {
    const m = { ...motion, c: [x, y] };
    ball(x, y, r, 'messing', 'skjult', { motion: m });
    const tw = ((Math.PI * 2 * r) / teeth) * 0.42, th = o.th || 0.42;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      poly([[r - 0.1, -tw / 2], [r + th, -tw * 0.36], [r + th, tw * 0.36], [r - 0.1, tw / 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), 'messing', 'skjult', { motion: m });
    }
    gears.push({ x, y, r, teeth, th, tw, motion: m, look: o.look || 'messing' });
  };
  const feather = (x, y) => dun.push({ id: dun.length, x, y });
  const lamp = (x, y, r, g, b, i = 1, R = 9, z = 1.5) => lamps.push({ x, y, z, c: [r * i, g * i, b * i], R });
  // Rosa ting er trampoliner
  const tramp = (x, top, w, o = {}) => box(x, top, w, 0.22, 'gummi', 'trampoline', { leg: 0.5, ...o });
  // Snelle: noe å slynge seg rundt
  const spool = (x, y, o = {}) => spools.push({ x, y, ...o });
  // Port: lukker seg bak deg i lett modus
  const port = (y, look, w = y > 60 ? 27 : 22.9) => { const s = box(0, y, w, 0.25, 'tre', 'skjult'); s.gate = shapes.filter((q) => q.gate !== undefined).length; s.top = y; s.slag = look; };
  // Knapp: holdes nede av deg eller av halvparten du legger igjen. hold = sekunder den henger igjen etterpå
  const knapp = (id, x, y, hold, farge, kabel, z = -2.86) => buttons.push({ id, x, y: y + 0.26, hold, farge, kabel, z });
  // Takt: sol (0) og måne (1). Hvert sprett bytter hvilke som finnes
  const plate = (x, y, w, takt, o = {}) => box(x, y, w, 0.26, 'messing', 'plate', { takt, ...o });
  // Vifte: løfter deg bare når du er flat som et seil
  const vifte = (x, y0, y1, w, o = {}) => { winds.push({ x0: x - w / 2, x1: x + w / 2, y0, y1, vx: 0, vy: 7.5, opp: true, ...o }); fans.push({ x, y: y0, w, y1, knapp: o.knapp, varm: o.varm }); };
  // Portalpar: [x, y, vinkel i grader]. Munningen peker dit vinkelen sier
  const portal = (id, [x, y, a], [x2, y2, a2], o = {}) => { const r = Math.PI / 180, n = portals.length; portals.push({ id: n, par: id, x, y, a: a * r, w: 0.85, to: n + 1 }, { id: n + 1, par: id, x: x2, y: y2, a: a2 * r, w: 0.75, to: n, ...(o.knapp ? { knapp: o.knapp, a2: o.a2 * r } : {}), fot: o.fot }); };
  const prop = (kind, x, y, z, o = {}) => props.push({ kind, x, y, z, ...o });

  // === 1. SKRAPHAUGEN 0–20 ==========================================================
  poly([[-60, -3], [60, -3], [60, 0], [-60, 0]], 'stein', 'jord');
  // Tårnveggene: glatte, og bare der tårnet er åpnet mot oss
  box(-11.4, 66, 0.8, 46, 'blank', 'vegg'); box(11.4, 66, 0.8, 46, 'blank', 'vegg');
  // Ytterst på tomta: to containere som peker deg tilbake
  for (const x of [-21, 21]) box(x, 7, 5, 7, 'blank', 'container');
  box(-3.7, 0.55, 2.3, 0.55, 'gummi', 'madrass');
  box(-0.4, 1.35, 1.5, 1.35, 'tre', 'kasse');
  box(2.3, 2.7, 1.5, 2.7, 'tre', 'kasse');
  block(6.0, 2.5, 1.5, 2.5, 'kjoleskap');
  // Læregåte: porten er åpen så lenge noe ligger på knappen
  knapp('a', -6.0, 0, 0.25, 0x35c9b0, [[-6, 0.3], [-5.15, 0.3], [-5.15, 4.5], [3.95, 4.5]]); box(3.95, 8.4, 0.3, 8.4, 'blank', 'sjalusi', { knapp: 'a' });
  spool(5.2, 6.1); // første slynge: opp på containeren
  block(0.9, 8.4, 5.2, 2.5, 'container');
  // Rullegitteret stenger veien fra madrassen rett opp på containeren. Knappen oppå åpner det for godt, så du kan falle ned igjen
  knapp('e', 1.6, 8.4, 1e9, 0xe8527a, [[1.6, 8.6], [1.6, 9.6], [-1.86, 9.6]]); box(-1.86, 19.9, 0.3, 14.2, 'blank', 'sjalusi', { knapp: 'e' });
  box(-14.6, 1.9, 2.4, 1.9, 'rust', 'vaskemaskin');
  ball(8.9, 0.8, 0.8, 'gummi', 'dekk');
  // Gåte: bilen er for høy. Madrassen nede ved bakken er svaret, hvis du faller fra containeren
  block(-8.2, 14.9, 1.9, 1.1, 'bil');
  // Gåte: knappen til luka ligger på bilen. Uten halvparten har du verken slynge eller luftsprett, men du har høyden, og madrassen ligger der nede
  knapp('b', -8.2, 14.9, 0.25, 0xff9a3c, [[-8.2, 15.0], [-7.0, 15.0], [-7.0, 19.5], [2.5, 19.5], [2.5, 20.3]]); box(2.5, 20.55, 6.8, 0.28, 'tre', 'luke', { knapp: 'b', luke: true });
  feather(8.9, 3.6); // bak kjøleskapet, over dekket
  feather(-9.4, 17.6);
  lamps.push({ x: -13.2, y: 4.4, z: 1.2, c: [1.0, 0.62, 0.4], R: 8, bare: true }); // starten skal ikke ligge i mørket
  lamps.push({ x: -6.8, y: 6.1, z: -1.9, c: [3.4, 0.95, 0.35], R: 10, bare: true, neon: true }); lamp(-1.0, 4.6, 1, 0.7, 0.35, 1.6, 9); lamp(4.2, 11.6, 1, 0.6, 0.25, 2.0, 11); lamp(-7.6, 17.6, 0.9, 0.7, 0.45, 1.4, 9);

  // Hemmelig 1: vaskemaskinen. Klem deg ned i den (S), så sentrifugeres du opp til bilen
  const spin = []; for (let i = 0; i <= 44; i++) { const a = Math.PI / 2 - (i / 44) * Math.PI * 7; spin.push([-14.6 + Math.cos(a) * 0.3, 0.85 + Math.sin(a) * 0.3]); }
  secrets.push({ id: 'vask', til: 15, mouth: [-15.6, 1.9, -13.6, 2.5], need: 'ned', hold: 0.8, v: 6, pts: [[-14.6, 2.1], ...spin, [-14.6, 0.9], [-14.6, 2.2]], out: [0, 23.4] });

  // === 2. VERKSTEDET 20–42 ==========================================================
  block(-5.95, 20.6, 10.1, 0.7, 'gulv', 'tre');
  block(8.45, 20.6, 5.1, 0.7, 'gulv', 'tre');
  box(8.0, 21.1, 1.9, 0.5, 'tre', 'benk');
  // Magnetene. Den første går bare når knappen holdes, den andre bare når den ikke gjør det
  const magnet = (x, y, R, F, cycle, phase = 0, o = {}) => { magnets.push({ x, y, R, F, cycle, phase, ...o }); ball(x, y, 0.62, 'rust', 'magnet', { mag: magnets.length - 1 }); };
  // Gåte: legg halvparten på knappen og la den første magneten ta deg. Kall så halvparten hjem mens du henger der
  knapp('c', -9.8, 20.6, 0.25, 0xa58bff, [[-9.8, 20.9], [-9.8, 27.6], [-4.2, 27.6], [-4.2, 32.55], [1.1, 32.55]]);
  magnet(-4.2, 27.6, 7.0, 110, null, 0, { knapp: 'c', naar: true });
  // Kranen: en magnet på skinne under taket. Den går når ingen holder knappen, og den er eneste vei bort til åpningen til høyre
  { const m = { kind: 'gli', dx: 13.0, dy: 0, period: 11, phase: 0.1, c: [-5.4, 31.6] }; magnets.push({ x: -5.4, y: 31.6, R: 5, F: 110, cycle: null, knapp: 'c', naar: false, motion: m, kran: true }); ball(-5.4, 31.6, 0.62, 'rust', 'magnet', { mag: magnets.length - 1, motion: m }); }
  // Pressa: båndet drar deg tilbake mot åpningen, og tre stanser slår i bølge mot deg
  box(-7.8, 33.4, 6.4, 0.5, 'stein', 'staal'); box(0.8, 33.4, 10.8, 0.5, 'rust', 'belte', { belte: 1.15 }); box(9.9, 33.4, 1.9, 0.5, 'tre', 'list');
  box(4.2, 36.85, 13.5, 0.3, 'rust', 'staal'); box(-3.75, 36.85, 2.4, 0.22, 'tre', 'raatten', { felle: true });
  for (const [i, x] of [4.2, 1.0, -2.2].entries()) { box(x, 38.5, 1.6, 3.15, 'blank', 'skjult', { stanse: i, motion: { kind: 'stans', period: 2.7, phase: i * 0.37, D: 1.9, c: [x, 36] } }); block(x, 39.3, 2.0, 2.45, 'stansehus'); }
  // Lokket over ambolten gir bare etter når det smeller
  box(-7.9, 37.1, 5.9, 0.25, 'rust', 'luke', { smell: true });
  box(-6.9, 34.6, 1.7, 0.35, 'stein', 'ambolt');
  // Dyttemagnet: en kanon med tålmodighet
  magnet(-6.9, 34.0, 3.4, -210, [[1, 0.32], [0, 2.6]], 0, { gun: true });
  peg(-6.0, 39.6);
  // Hemmelig 2: ventilasjonen bak verktøyet suger deg opp langs veggen
  secrets.push({ id: 'vent', til: 42, mouth: [-11, 29.8, -10.0, 31.4], need: 'venstre', hold: 0.1, v: 9, pts: [[-10.4, 30.6], [-10.55, 31.6], [-10.55, 37.8], [-10.3, 38.6], [-9.8, 38.8]], out: [6.2, 8.2] });
  feather(-8.8, 28.6); feather(8.9, 36.0);
  lamp(-5.5, 23.8, 1, 0.75, 0.42, 1.8, 10); lamp(1.6, 29.6, 1, 0.72, 0.4, 1.4, 9); lamp(6.8, 34.4, 1, 0.75, 0.42, 1.6, 10); lamp(-5.0, 38.4, 0.5, 0.75, 1, 1.4, 9);

  // === 3. KLOKKEVERKET 42–66 ========================================================
  // Hemmelig 3: sitt på gjøkuret når det slår
  box(9.75, 46.6, 1.3, 1.4, 'tre', 'gjokur');
  launchers.push({ id: 'gjok', til: 60, x: 9.75, y: 46.6, box: [9.0, 46.7, 10.5, 47.2], period: 9, vx: 0, vy: 22.5 });
  gear(5.2, 45.6, 1.7, 10, { kind: 'tick', period: 1, snap: 0.16, step: Math.PI / 10 });
  gear(0.6, 48.5, 2.3, 14, { kind: 'spin', speed: -0.95 });
  // Sol og måne: hvert sprett bytter hvilke plater som finnes
  plate(-4.4, 51.6, 1.3, 0);
  gear(-7.2, 53.2, 1.3, 8, { kind: 'tick', period: 1, snap: 0.16, step: -Math.PI / 8 });
  plate(-3.5, 56.4, 1.2, 1);
  // Pendelen
  const pend = { kind: 'pendel', amp: 0.62, period: 3.9, c: [1.6, 64.4] };
  spool(1.6, 57.6, { motion: pend, look: 'pendel' }); // Gåte: slynge i fart, slipp når den svinger dit du skal
  props.push({ kind: 'pendel', motion: pend, x: 1.6, y: 57.6, z: 0 });
  box(8.2, 61.8, 1.1, 0.3, 'messing', 'brakett');
  box(1.25, 61.8, 1.0, 0.3, 'messing', 'brakett');
  // Gåte: to lag over hverandre, sol og måne. Du må bytte takt mellom dem, i lufta
  for (const x of [-1.05, 3.55]) box(x, 65.8, 0.24, 2.5, 'blank', 'sjakt');
  plate(1.25, 63.6, 4.36, 0, { lag: true }); plate(1.25, 66.4, 4.36, 1, { lag: true });
  feather(-8.6, 57.0); feather(8.9, 49.0);
  lamp(3, 44.8, 1, 0.66, 0.3, 1.6, 10); lamp(-4.4, 52.8, 1, 0.68, 0.32, 1.5, 9); lamp(5.2, 61.0, 1, 0.68, 0.32, 1.6, 10);

  // === 4. TAKET 66–86 ===============================================================
  block(-6.1, 66.4, 10.1, 0.7, 'gulv', 'kork'); block(7.35, 66.4, 7.6, 0.7, 'gulv', 'kork');
  // Glatte skråtak: alt renner mot takrenna
  poly([[-9.4, 67.6], [-9.4, 67.2], [-4.6, 69.9], [-4.6, 70.6]], 'is', 'tak');
  peg(-0.9, 69.8, 'spiker', { look: 'antenne' });
  block(-3.6, 71.0, 1.1, 1.6, 'pipe', 'stein');
  peg(-0.8, 73.8, 'spiker', { look: 'antenne' });
  poly([[0.6, 74.6], [7.4, 71.4], [7.4, 71.9], [0.6, 75.1]], 'is', 'tak');
  box(0.2, 75.5, 0.7, 1.4, 'stein', 'pipestein');
  // Gåte: portalene. Pipa nede til høyre henger sammen med den øverst til venstre, og farten blir med ut.
  // Fall langt nok, og la halvparten holde knappen som vipper den øverste pipa oppover
  block(6.2, 77.3, 1.4, 1.2, 'pipe', 'stein'); knapp('d', 6.2, 77.3, 0.25, 0x35c9b0, [[6.2, 77.4], [6.2, 81.0], [-9.4, 81.0], [-9.4, 79.6]], -1.3);
  box(9.5, 68.0, 1.9, 1.6, 'blank', 'portalpipe'); portal('tak', [9.5, 68.0, 90], [-9.6, 78.9, 0], { knapp: 'd', a2: 58 });
  pipes.push({ id: 'takrenna', mouth: [7.3, 70.0, 8.5, 71.0], pts: [[7.9, 70.6], [9.2, 70.2], [11.4, 68.4], [12.5, 67.2], [12.5, 44], [13.1, 42.5], [13.1, 24], [12.5, 22.5], [12.5, 2.4], [11.9, 1.2], [10.6, 0.75]] });
  // Hemmelig 4: pipene henger sammen
  secrets.push({ id: 'pipe', til: 86.5, mouth: [-4.3, 71.0, -2.9, 71.6], need: 'ned', hold: 0.8, hide: true, v: 14, pts: [[-3.6, 71.2], [-3.6, 68.2], [6.2, 68.2], [6.2, 77.6]], out: [-2.1, 17.8] });
  feather(8.4, 82.2); feather(-8.9, 73.4);
  lamp(-3.6, 72.6, 1, 0.7, 0.4, 1.2, 8); lamp(4.3, 79.6, 1, 0.72, 0.42, 1.3, 9);

  // === 5. LEDNINGENE 86–106 =========================================================
  peg(0.5, 89.5, 'ledning'); peg(-3.8, 91.4, 'ledning');
  box(-7.3, 93.7, 1.4, 0.3, 'tre', 'tverrtre');
  winds.push({ x0: -7, y0: 94, x1: 9, y1: 101, vx: 7, vy: 0, period: 5, phase: 0, min: 0 });
  peg(-3.6, 95.8, 'ledning'); peg(1.2, 97.0, 'ledning');
  box(5.6, 98.2, 1.4, 0.3, 'tre', 'tverrtre');
  // Gåte: nettet slipper bare gjennom halve deg, og er golv for hele. Oppdriften ved trafoen bærer den som er flat
  box(0, 104.4, 26, 0.2, 'tre', 'nett', { rist: true, luke: true });
  spool(3.0, 108.2);
  vifte(9.7, 95.0, 107.0, 2.6);
  // Hemmelig 5: sikringsskapet. Du blir til strøm og følger ledningene
  secrets.push({ id: 'strom', til: 100, mouth: [-10.2, 88.7, -9.2, 89.7], need: 'venstre', hold: 0.05, v: 15, spark: true, pts: [[-9.7, 89.2], [-9.3, 92.6], [-7.3, 95.6], [-6.0, 94.9], [-4.4, 95.4], [-2.8, 95.3], [-1.2, 96.4], [0.4, 96.1], [2.0, 97.2], [3.6, 97.7], [5.6, 99.6]], out: [0, 6] });
  feather(-9.0, 98.6); feather(9.0, 94.0);

  // === 6. HIMMELEN 106–128 ==========================================================
  box(-5.0, 105.8, 1.2, 0.3, 'tre', 'tverrtre');
  peg(-1.6, 109.4, 'ballong');
  // Tyngdekraften slipper taket her oppe
  box(3.2, 113.4, 1.4, 0.7, 'kork', 'sky', { takt: 0 });
  // Gåte: samme to lag som i klokka, bare større, og du veier nesten ingenting
  box(0, 118.0, 26, 0.4, 'kork', 'skylag', { takt: 0 }); box(0, 122.6, 26, 0.4, 'kork', 'skylag', { takt: 1 });
  vifte(7.6, 106.0, 116.4, 2.6, { varm: true });
  winds.push({ x0: -9, y0: 113, x1: 9, y1: 118.8, vx: -6, vy: 0, period: 7, phase: 2, min: 0 });
  spool(0.4, 125.0, { motion: { kind: 'gli', dx: -3.4, dy: 0, period: 5.5 }, look: 'drage' });
  box(8.3, 108.6, 1.4, 0.7, 'gummi', 'sky'); box(-8.4, 113.0, 1.3, 0.7, 'gummi', 'sky');
  // Hemmelig 6: vekk den sovende fuglen
  box(-9.7, 108.4, 1.2, 0.6, 'kork', 'sky');
  secrets.push({ id: 'fugl', til: 121.5, mouth: [-10.3, 108.5, -9.1, 109.2], need: 'stille', hold: 1.4, v: 6.5, bird: true, pts: [[-9.7, 108.9], [-10.2, 111], [-9.4, 113.2], [-5.2, 115.4], [-2.6, 118.2], [2.2, 121.9], [4.9, 121.7]], out: [0, 1] });
  feather(7.8, 113.4); feather(-7.4, 121.0);

  port(20.25, 'planker'); port(41.6, 'planker'); port(65.95, 'planker'); port(86.6, 'nett'); port(104.0, 'sky');
  const texts = [], L = { shapes, pegs, secrets, launchers, texts, lamps, buttons, dun }, over = hoyt({ L, box, poly, ball, peg, spool, knapp, feather, lamp, port, winds, vifte });

  // Ledningene mellom isolatorene: [x, y] er et stolpefeste, tall er en knagg
  const pi = (x, y) => pegs.findIndex((p) => p.x === x && p.y === y);
  const wires = [
    [[3.8, 89.0], pi(0.5, 89.5), pi(-3.8, 91.4), [-7.3, 93.2]],
    [[-7.3, 95.6], pi(-3.6, 95.8), pi(1.2, 97.0), [5.6, 99.6]],
    [[5.6, 99.9], [-5.0, 107.0]],
  ];

  // Malt på veggene: [tekst, x, y, z, høyde]
  texts.push(
    ['every hop flips the day', -4.2, 49.4, -2.93, 0.42],
    ['shiny = slippery', -6.6, 68.2, -1.0, 0.4],
  );

  // Alt over legges oppå det som er lagt til under det
  const sett = new Set(), en = (o, ...k) => { for (const q of k) if (typeof o?.[q] === 'number') o[q] = Y(o[q]); }, par = (l) => l?.forEach((p) => { p[1] = Y(p[1]); }), rute = (r) => { r[1] = Y(r[1]); r[3] = Y(r[3]); };
  const vandrer = (o) => { const m = o.motion; if (m?.c && !sett.has(m)) { sett.add(m); m.c[1] = Y(m.c[1]); } };
  for (const s of shapes) { if (s.verts) par(s.verts); else en(s, 'y'); en(s, 'top'); vandrer(s); }
  for (const l of [pegs, magnets, dun, lamps, props, gears, spools, buttons, fans, portals, over.bobler, over.tagger, over.ting]) for (const o of l) { en(o, 'y', 'y1'); vandrer(o); par(o.kabel); }
  for (const w of [...winds, ...over.snu]) en(w, 'y0', 'y1');
  for (const p of [...pipes, ...secrets]) { par(p.pts); rute(p.mouth); en(p, 'til'); } for (const q of launchers) { en(q, 'y', 'til'); rute(q.box); }
  for (const w of wires) par(w.filter(Array.isArray)); for (const t of texts) t[2] = Y(t[2]); for (const b of over.bilder) par(b.linjer);
  for (const o of [over.lokk, over.lokk.hard, over.lokk.lett]) en(o, 'y', 'y0');
  rom({ L, box, block, peg, spool, plate, knapp, port, lamp, vifte, magnet, portal, ...over });

  return {
    shapes, pegs, magnets, winds, dun, pipes, lamps, props, gears, texts, wires, secrets, launchers, spools, buttons, fans, portals, ...over,
    start: { x: -12, y: 0.17 }, ground: 0, top: TOPP,
    end: { x: -4.2, y: Y(254.7), r: 1.4 },
  };
}

export const TOPP = Math.round(Y(254)), SNARVEIER = 8; // høyden på reiret og antall skjulte veier
export const ZONES = [
  { id: 'skrap', name: 'The Scrapheap', y: -10 },
  { id: 'verk', name: 'The Workshop', y: Y(20.5) },
  { id: 'klokke', name: 'The Clockwork', y: Y(41.8) },
  { id: 'tak', name: 'The Rooftops', y: Y(66.2) },
  { id: 'ledning', name: 'The Wires', y: Y(86) },
  { id: 'himmel', name: 'The Sky', y: Y(106) },
  { id: 'torden', name: 'The Thunderhead', y: Y(127) },
  { id: 'trekk', name: 'The Flyway', y: Y(148) },
  { id: 'boble', name: 'The Bubble Works', y: Y(169.2) },
  { id: 'nordlys', name: 'The Northern Lights', y: Y(190.2) },
  { id: 'stjerner', name: 'The Constellations', y: Y(211) },
  { id: 'bane', name: 'The Orbit', y: Y(232.2) },
];
