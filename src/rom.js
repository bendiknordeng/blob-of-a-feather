// Gåterommene: ett i hvert område over skraphaugen. Høydene her regnes fra golvet i rommet, som ligger på b meter.
import { INN, Y } from './hoyde.js';
export function rom(K) {
  const { L } = K; let b = 0; const H = (id) => INN[id][1];
  // Samme byggeklosser som ellers, bare med rommets eget nullpunkt
  const box = (x, y, ...r) => K.box(x, b + y, ...r), block = (x, y, ...r) => K.block(x, b + y, ...r), peg = (x, y, ...r) => K.peg(x, b + y, ...r), spool = (x, y, o) => K.spool(x, b + y, o), plate = (x, y, ...r) => K.plate(x, b + y, ...r);
  const knapp = (id, x, y, hold, farge, kabel, z = -2.86) => K.knapp(id, x, b + y, hold, farge, kabel.map(([u, v]) => [u, b + v]), z), port = (y, look) => K.port(b + y, look, b < Y(66) ? 22.9 : 27), lamp = (x, y, ...r) => K.lamp(x, b + y, ...r), vifte = (x, y0, y1, w, o) => K.vifte(x, b + y0, b + y1, w, o);
  const magnet = (x, y, R, F, c, f, o) => K.magnet(x, b + y, R, F, c, f, { ...o, tak: b + o.tak }), klode = (x, y, r, o) => K.klode(x, b + y, r, o), kaktus = (x, y, o) => K.kaktus(x, b + y, o), boble = (x, y) => K.boble(x, b + y), gaas = (x, y, ...r) => K.gaas(x, b + y, ...r), lyn = (x, y, ...r) => K.lyn(x, b + y, ...r), stjerne = (x, y) => K.stjerne(x, b + y);
  const fjaer = (id, x, y) => Object.assign(L.dun[id], { x, y: b + y });
  // Et tak fra vegg til vegg med åpninger i: [fra, til]
  const tak = (y, h, mat, look, hull, kant = 13, o = {}) => { let x = -kant; for (const [p, q] of [...hull, [kant, kant]]) { if (p - x > 0.05) box((x + p) / 2, y, p - x, h, mat, look, o); x = q; } };
  // Råtne bord ligger der du lander når du har bommet, rett over hullet i golvet under
  const raatten = (y, x0, x1) => box((x0 + x1) / 2, y, x1 - x0, 0.22, 'tre', 'raatten', { felle: true });
  const luke = (y, x0, x1, id, h = 0.28) => box((x0 + x1) / 2, y - 0.05, x1 - x0, h, 'tre', 'luke', { knapp: id, luke: true });

  // --- Verkstedet: magneten slipper deg ikke før noen bryter strømmen, og døra står ikke åpen lenge nok til å gå feil vei
  b = 42; port(-0.75, 'planker');
  block(-9.3, 0, 3.4, 0.7, 'gulv', 'tre'); block(0.6, 0, 6.0, 0.7, 'gulv', 'tre'); block(8.3, 0, 5.4, 0.7, 'gulv', 'tre'); raatten(0, 3.6, 5.6);
  knapp('p2', 9.6, 0, 0.25, 0xa58bff, [[9.6, 0.2], [10.5, 0.2], [10.5, 8.0], [2.6, 8.0], [2.6, 7.2]]); magnet(2.6, 6.6, 6, 110, null, 0, { knapp: 'p2', naar: true, tak: 11.4 });
  box(-6.6, 8.2, 1.4, 0.35, 'tre', 'hylle'); knapp('q2', -6.8, 8.2, 5, 0x35c9b0, [[-6.8, 8.4], [-8.4, 8.4], [-8.4, 10.9], [4.7, 10.9], [4.7, 11.3]]);
  spool(-1.2, 10.2);
  tak(11.6, 0.3, 'blank', 'staal', [[-5.4, -2.8], [3.0, 6.4]], 11, { topp: true }); raatten(11.6, -5.4, -2.8); luke(11.6, 3.0, 6.4, 'q2');
  magnet(-2.5, 16.0, 5, 110, [[1, 1.3], [0, 1.7]], 0, { tak: 19.3 });
  tak(20, 0.7, 'messing', 'gulv', [[-6.4, -3.9], [7.0, 9.0]], 11); raatten(20, 7.0, 9.0);
  fjaer(3, 2.6, 10.3); lamp(5, 4, 1, 0.75, 0.42, 1.6, 10); lamp(-6, 9.0, 0.6, 0.7, 1, 1.3, 9); lamp(3, 14.5, 1, 0.72, 0.4, 1.5, 10);

  // --- Klokkeverket: fire golv som bare finnes annethvert hopp. Hyllene som alltid finnes, er der du stiller klokka
  b += H('verk');
  plate(-1.45, 3.2, 19.1, 0, { lag: true }); box(9.55, 3.2, 2.9, 0.26, 'messing', 'brakett');
  plate(1.45, 6.4, 19.1, 1, { lag: true }); box(-9.55, 6.4, 2.9, 0.26, 'messing', 'brakett');
  plate(-6.2, 9.6, 9.6, 0, { lag: true }); plate(6.2, 9.6, 9.6, 0, { lag: true }); box(0, 9.6, 2.7, 0.26, 'messing', 'brakett');
  knapp('r3', 0.4, 9.6, 8, 0xffb03b, [[0.4, 9.8], [0.4, 15.2], [-8.5, 15.2]]);
  plate(0, 12.8, 22, 1, { lag: true });
  tak(16, 0.6, 'blank', 'gulv', [[-9.5, -7.5], [-5.6, -3.4]], 11, { topp: true }); raatten(16, -5.6, -3.4); luke(16, -9.5, -7.5, 'r3');
  port(15.65, 'planker'); fjaer(4, 5.5, 10.9); lamp(4, 1.8, 1, 0.66, 0.3, 1.5, 9); lamp(-5, 8.2, 0.6, 0.7, 1, 1.3, 9); lamp(5, 14.4, 1, 0.68, 0.32, 1.5, 9);

  // --- Takene: fall i ring til du har fart nok, og vipp så pipa ut av fallet
  b = Y(87.4) - H('tak'); port(-0.75, 'nett');
  block(-8.1, 0, 6.2, 0.7, 'gulv', 'kork'); block(5.6, 0, 10.8, 0.7, 'gulv', 'kork');
  knapp('d4', -9.6, 0, 0.25, 0x35c9b0, [[-9.6, 0.2], [-10.7, 0.2], [-10.7, 11.4], [7.6, 11.4], [7.6, 10.4]], -1.3);
  box(7.6, 1.1, 1.9, 1.1, 'blank', 'portalpipe', { fot: b }); K.portal('loop', [7.6, b + 1.1, 90], [7.6, b + 10, 122], { knapp: 'd4', a2: -90, fot: b });
  tak(20, 0.5, 'blank', 'staal', [[-2.8, 0.9]], 13, { topp: true });
  fjaer(6, 1.4, 17.2); lamp(-6, 3.5, 1, 0.7, 0.4, 1.2, 9); lamp(5, 13, 1, 0.72, 0.42, 1.2, 9);

  // --- Ledningene: nettet er luft for halve deg og golv for hele deg
  b += H('tak');
  knapp('w5', -9.4, 0, 0.25, 0x59f2a7, [[-9.4, 0.2], [-9.4, -0.6], [8.6, -0.6], [8.6, 0.2]], -1.2); vifte(8.6, 0.1, 9.6, 2.4, { knapp: 'w5' });
  for (const [x, w] of [[-8.1, 9.8], [6.35, 13.3]]) box(x, 6.6, w, 0.2, 'tre', 'nett', { rist: true }); raatten(6.6, -3.2, -0.3);
  box(-9.7, 7.6, 1.6, 0.3, 'tre', 'tverrtre'); knapp('v5', -9.7, 7.6, 6, 0xffd23f, [[-9.7, 7.4], [-9.7, 7.0], [1.2, 7.0]], -1.2); vifte(1.2, 6.9, 18.8, 2.2, { knapp: 'v5' });
  box(3.6, 18, 2.4, 0.3, 'tre', 'tverrtre'); box(-6.6, 18, 1.5, 0.3, 'tre', 'tverrtre'); port(17.2, 'nett');
  fjaer(9, 5.4, 8.6);

  // --- Himmelen: dragene bærer deg videre, men skyen du skal lande på, må finnes når du kommer
  b = Y(118);
  box(9.3, 0.9, 2.6, 0.7, 'kork', 'sky'); box(-9.6, 0.9, 1.8, 0.7, 'kork', 'sky'); port(0.1, 'sky');
  const drage = (x, y, dx, period, phase = 0) => spool(x, y, { motion: { kind: 'gli', dx, dy: 0, period, phase }, look: 'drage' });
  drage(4.2, 8.4, -3.4, 5); tak(12.4, 0.7, 'kork', 'uvaer', [[-9.6, -7.2], [2.6, 5.2]], 13); raatten(12.4, 2.6, 5.2); box(-8.4, 12.4, 2.5, 0.6, 'kork', 'sky', { takt: 1 });
  drage(-0.6, 17.4, 5.2, 6, 0.3);
  tak(22, 0.7, 'kork', 'uvaer', [[-5.4, -3.0], [6.8, 9.2]], 13); raatten(22, -5.4, -3.0); box(8.0, 22, 2.5, 0.6, 'kork', 'sky', { takt: 0 }); fjaer(11, -5.6, 10.4);

  // --- Tordenskyen: tre lyn på rad. Trykk til rett tid, så rekker du alle tre før luka lukker seg
  b = Y(148.2) - H('torden'); port(-0.95, 'sky');
  box(-1.0, 0, 4.4, 0.7, 'kork', 'uvaer'); knapp('f7', -2.4, 0, 8.6, 0xffd23f, [[-2.4, -0.3], [-10.8, -0.3], [-10.8, 19.2], [1.2, 19.2]], -0.9);
  lyn(4.4, 0.6, 17.4, 4); lyn(9.0, 7.0, 17.4, 4, { fase: 2.1 }); lyn(2.6, 13.4, 21.8, 4, { fase: 0.2 });
  tak(20, 0.7, 'kork', 'uvaer', [[1.4, 4.2], [5.8, 8.0]], 13); luke(20, 1.4, 4.2, 'f7'); raatten(20, 5.8, 8.0); fjaer(13, 6.4, 12.6);
  lamp(3, 5, 0.7, 0.8, 1, 0.9, 12); lamp(3, 15, 0.7, 0.8, 1, 0.9, 12);

  // --- Fugletrekket: en gås kan løfte halve deg opp til noe du ikke når
  b = Y(169.4) - H('trekk'); port(-0.95, 'sky');
  box(-4.7, 0, 5.0, 0.6, 'kork', 'sky'); box(2.4, 0.2, 1.6, 0.6, 'kork', 'sky');
  gaas(-9.4, 2.0, 0, 6, { opp: 5.6, loft: 1.6 }); box(-9.4, 9.1, 1.8, 0.6, 'kork', 'uvaer'); knapp('g8', -9.4, 7.98, 0.4, 0x7fd4ff, [[-9.4, 8.7], [-9.4, 9.8], [7.2, 9.8], [7.2, 10.6]], -0.9); L.buttons.at(-1).tak = true;
  gaas(6.2, 2.6, 0, 6, { opp: 7.0, loft: 1.6 });
  tak(11, 0.7, 'kork', 'uvaer', [[-2.0, 0.6], [5.8, 8.6]], 13); raatten(11, -2.0, 0.6); luke(11, 5.8, 8.6, 'g8');
  spool(1.2, 15.2); fjaer(15, -1.4, 16.6);

  // --- Boblefabrikken: to spalter for en halv, og en åpning for en hel
  b = Y(190.4) - H('boble'); port(-0.85, 'sky');
  const glass = (y, hull) => tak(y, 0.35, 'blank', 'glass', hull, 12.6, { topp: true });
  box(-6.3, 0, 12.6, 0.5, 'stein', 'emalje'); box(8.95, 0, 7.3, 0.5, 'stein', 'emalje');
  boble(-4.8, 2.2); kaktus(-3.4, 4.4, { dx: 4.6, period: 5.5 }); kaktus(4.4, 4.6);
  glass(6, [[1.2, 3.8], [6.0, 7.8]]); raatten(6, 1.2, 3.8); knapp('h9', -9.6, 6, 0.25, 0xff6fd0, [[-9.6, 6.2], [-11, 6.2], [-11, 12.2], [-3.4, 12.2], [-3.4, 12.7]], -0.9);
  boble(4.6, 8.2); kaktus(2.4, 10.4, { dy: 2.0, period: 3.8 }); kaktus(-1.0, 8.2, { dy: 2.4, period: 3.0 }); glass(13, [[-4.4, -2.6], [1.4, 4.0]]); raatten(13, 1.4, 4.0); luke(13, -4.4, -2.6, 'h9');
  boble(-8.4, 15.0); kaktus(-5.2, 18.4, { dx: 5.6, period: 4.6 }); fjaer(16, 9.4, 16.2);
  lamp(0, 3, 1, 0.75, 0.9, 1.1, 12); lamp(3, 10, 0.8, 0.9, 1, 1, 11); lamp(-4, 16, 1, 0.8, 0.9, 1, 11);

  // --- Nordlyset: samme plater, men nå må noe av deg bli igjen på riktig side av verden
  b = Y(208.4); Object.assign(K.snu[0], { y1: b + 16.2 }); const pil = (x, y, opp) => K.pil(x, b + y, opp);
  box(8.5, 9, 6.6, 0.5, 'stein', 'rim'); box(-6.6, 10, 11.0, 0.5, 'stein', 'rim'); pil(4.2, 15.4, -1); pil(-3.4, 0, 1);
  knapp('j1', 10.4, 9, 0.25, 0x7fd4ff, [[10.4, 9.2], [11.3, 9.2], [11.3, 15.1], [-8.0, 15.1]], -0.9);
  tak(16, 0.6, 'stein', 'rim', [[-10.2, -8.0], [0.4, 2.4]], 12.6); raatten(16, 0.4, 2.4); luke(16, -10.2, -8.0, 'j1'); box(-4.6, 15.4, 0.5, 2.2, 'blank', 'istapp');
  for (const x of [-12.3, 12.3]) box(x, 16, 0.9, 16, 'blank', 'istapp'); port(-0.95, 'sky'); fjaer(18, 1.6, 7.6);
  lamp(-5, 6, 0.3, 1, 0.65, 1.3, 12); lamp(6, 6, 1, 0.45, 0.85, 1.2, 11); lamp(4, 13.5, 0.4, 0.7, 1, 1.2, 11);

  // --- Stjernebildene: fem stjerner i ett strøk
  b = Y(211.2);
  { const P = [[0.2, 3.0], [-4.4, 4.6], [-9.0, 6.8], [-4.6, 9.2], [0.8, 10.6]]; K.bilder.push({ id: 'svane', navn: 'The Swan', stjerner: P.map(([x, y]) => stjerne(x, y)), tid: 13, hold: 9, linjer: [...P, [4.4, 13.6]].map(([x, y]) => [x, b + y]) }); }
  box(6.6, 11.4, 2.8, 0.3, 'kork', 'lys', { knapp: 'svane', bro: true }); box(-7.4, 1.6, 1.8, 0.6, 'gummi', 'sky');
  tak(16.4, 0.4, 'blank', 'hvelv', [[-3.4, -0.8], [7.6, 10.8]], 12.6, { topp: true }); raatten(16.4, -3.4, -0.8); box(4.6, 17, 5, 0.5, 'kork', 'papp'); port(15.9, 'sky'); fjaer(20, -6.8, 8.2);
  lamp(-3, 6, 0.65, 0.7, 1, 1.2, 13); lamp(4, 13, 0.75, 0.65, 1, 1.2, 12);

  // --- Banen: to kloder på samme bryter. Den ene trekker når den er på, den andre når den er av
  b = Y(232.4); knapp('m1', 4.4, 0, 0.02, 0x7fd4ff, [[4.4, -0.2], [5.8, -0.2], [5.8, 4.4], [4.6, 8.4]], -0.9);
  klode(-4.8, 5.4, 1.0, { farge: 2, rekk: 3.4, trekk: 'm1' }); klode(4.4, 10.0, 1.0, { farge: 1, rekk: 3.6, trekk: 'm1', av: true });
  knapp('m2', 4.4, 11.0, 0.02, 0xffa34d, [[4.4, 10.9], [3.0, 12.4], [-3.6, 14.4]], -0.9); klode(-4.8, 14.8, 1.0, { farge: 3, rekk: 3.6, trekk: 'm2' });
  box(3.0, 20, 4.6, 0.5, 'blank', 'papp', { topp: true }); port(19.1, 'sky'); fjaer(22, 0.2, 13.4); lamp(-3, 8, 1, 0.8, 0.6, 1.0, 12); lamp(3, 15, 0.8, 0.7, 1, 1.0, 12);
}
