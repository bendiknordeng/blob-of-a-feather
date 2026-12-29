// Over skyene: seks områder til, fra tordenskyen til månen. Hvert har sin egen lov.
export function hoyt({ L, box, poly, ball, peg, spool, knapp, feather, lamp, port, winds, vifte }) {
  const { shapes, pegs, secrets, launchers, texts } = L, snu = [], bobler = [], tagger = [], bilder = [], ting = [];
  const lyn = (x, y, v, period, o = {}) => { box(x, y, 1.7, 0.3, 'messing', 'kobber'); launchers.push({ id: 'lyn' + launchers.length, lyn: true, x, y, box: [x - 0.95, y + 0.1, x + 0.95, y + 0.6], period, vx: 0, vy: v, ...o }); };
  const gaas = (x, y, dx, period, o = {}) => peg(x, y, 'gaas', { motion: { kind: 'gli', dx, dy: o.dy || 0, period, phase: o.phase || 0 }, loft: o.loft || 1.5, opp: o.opp ?? 1.2 });
  const kaktus = (x, y, o = {}) => tagger.push({ x, y, r: 0.42, motion: o.dx || o.dy ? { kind: 'gli', dx: o.dx || 0, dy: o.dy || 0, period: o.period || 5, phase: o.phase || 0 } : null });
  const stjerne = (x, y) => { peg(x, y, 'stjerne', { life: 2.0, maks: 0.35 }); return pegs.length - 1; };
  const klode = (x, y, r, o = {}) => ball(x, y, r, 'kork', 'klode', { planet: true, rekk: o.rekk || 3.6, trekk: o.trekk, av: o.av, farge: o.farge, ring: o.ring, motion: o.motion ? { ...o.motion, c: [x, y] } : undefined });

  // === 7. TORDENSKYEN 127–148 =======================================================
  // Lynet slår ned i kobberplatene i fast takt. Står du der, blir du med opp
  box(-4.6, 127.4, 3.4, 0.7, 'kork', 'uvaer');
  box(-0.6, 129.0, 1.3, 0.6, 'kork', 'uvaer');
  lyn(3.2, 129.6, 18.6, 4);
  box(7.0, 137.4, 2.0, 0.7, 'kork', 'uvaer');
  // Gåte: den andre platen er ikke koblet til noe. Legger du halvparten på bryteren, er kretsen sluttet
  box(1.2, 139.0, 2.3, 0.6, 'kork', 'uvaer'); knapp('f', 1.5, 139.0, 0.02, 0xffd23f, [[1.5, 138.7], [0.6, 137.9], [-2.4, 137.9], [-3.4, 138.6]], -0.9);
  lyn(-3.6, 139.0, 19.8, 4, { knapp: 'f' });
  box(9.6, 131.0, 1.4, 0.7, 'kork', 'uvaer');
  feather(10.2, 134.2); feather(-9.4, 144.6); box(-9.6, 142.4, 1.2, 0.6, 'kork', 'uvaer');

  // === 8. FUGLETREKKET 148–169 ======================================================
  // Gjessene orker halve deg. Er du hel, synker de
  box(-1.0, 148.2, 3.8, 0.7, 'kork', 'uvaer');
  gaas(-8.6, 150.9, 6.4, 8); gaas(7.4, 153.0, -7.6, 9, { phase: 0.35 });
  box(8.7, 155.0, 2.2, 0.7, 'kork', 'sky');
  // Gåte: fra øya går det ingen vei videre, bare en gås som er sterk nok til halve deg
  gaas(3.6, 156.8, 1.2, 5, { opp: 7.0, loft: 1.7 });
  box(-0.4, 165.8, 2.2, 0.7, 'kork', 'sky');
  gaas(-8.8, 163.2, 3.4, 6); box(-9.6, 160.4, 1.4, 0.7, 'gummi', 'sky');
  winds.push({ x0: -11, y0: 158, x1: 11, y1: 165, vx: 4, vy: 0, period: 6, phase: 1, min: 0 });
  feather(-9.8, 156.4); feather(9.6, 163.6);

  // === 9. BOBLEFABRIKKEN 169–190 ====================================================
  // Inni en boble flyter du. Alt som er spisst, avslutter turen
  const boble = (x, y) => { bobler.push({ x, y }); ting.push({ kind: 'blaser', x, y: y - 1.0 }); };
  box(-4.7, 169.4, 5.0, 0.6, 'stein', 'emalje');
  boble(1.4, 172.0); kaktus(2.4, 175.4); kaktus(-1.6, 177.6, { dx: 5.4, period: 5 });
  box(8.2, 178.8, 2.6, 0.5, 'stein', 'emalje');
  // Gåte: spalten i glasset er for smal for en hel boble. Halve deg får en liten en
  boble(4.8, 181.0); box(-8.1, 184.3, 9.0, 0.35, 'blank', 'glass', { topp: true }); box(-0.65, 184.3, 3.7, 0.35, 'blank', 'glass', { topp: true }); box(8.2, 184.3, 8.8, 0.35, 'blank', 'glass', { topp: true }); box(2.5, 184.3, 2.6, 0.22, 'tre', 'raatten', { felle: true }); kaktus(0.4, 181.0, { dy: 2.0, period: 3.6 });
  box(-8.4, 186.6, 2.0, 0.5, 'stein', 'emalje');
  boble(-5.0, 187.4); kaktus(-1.4, 187.2, { dy: 1.9, period: 3.2 });
  // Hemmelig 7: luftpost
  box(-9.8, 171.8, 1.3, 0.5, 'stein', 'emalje'); ting.push({ kind: 'postkasse', x: -9.8, y: 171.8 });
  secrets.push({ id: 'post', til: 188.4, mouth: [-10.4, 171.8, -9.2, 172.5], need: 'ned', hold: 0.8, v: 13, pts: [[-9.8, 172.1], [-10.6, 174.5], [-10.9, 180], [-10.9, 186.0], [-10.0, 188.2], [-8.6, 188.4]], out: [0, 2] });
  feather(-8.6, 177.4); feather(10.0, 187.0);

  // === 10. NORDLYSET 190–211 ========================================================
  // Én regel i hele området: ▲ snur alt opp, ▼ snur alt ned, og det blir sånn til du treffer neste plate
  const pil = (x, y, opp) => { knapp((opp > 0 ? 'opp' : 'ned') + L.buttons.length, x, opp > 0 ? y : y - 0.52, 0.02, opp > 0 ? 0xff6fd0 : 0x59f2a7, []); Object.assign(L.buttons.at(-1), { opp, tak: opp < 0 }); };
  snu.push({ y0: 190.2, y1: 209.9 });
  box(-4.5, 190.4, 9.0, 0.5, 'stein', 'rim'); box(7.8, 190.4, 5.0, 0.5, 'stein', 'rim'); pil(-7.4, 190.4, 1);
  box(-7.05, 199.6, 11.1, 0.6, 'stein', 'rim'); box(7.4, 200.2, 10.4, 0.5, 'stein', 'rim');
  // Gåte: over veggen i taket, ned igjen, og så opp gjennom luka før den lukker seg
  box(3.6, 206.0, 0.5, 5.8, 'blank', 'istapp'); for (const x of [-12.3, 12.3]) box(x, 209.2, 0.9, 19.4, 'blank', 'istapp');
  box(-6.0, 208.4, 13.2, 0.6, 'stein', 'rim'); box(5.3, 208.4, 4.6, 0.6, 'stein', 'rim'); box(1.8, 208.4, 2.4, 0.22, 'tre', 'raatten', { felle: true }); box(11.5, 208.4, 2.2, 0.6, 'stein', 'rim'); pil(5.4, 207.8, -1);
  knapp('i', 6.0, 200.2, 2.6, 0x7fd4ff, [[6.0, 200.4], [4.4, 200.4], [4.4, 207.2], [7.6, 207.2]], -0.9); box(9.0, 208.3, 2.8, 0.28, 'tre', 'luke', { knapp: 'i', luke: true }); pil(11.2, 200.2, 1);
  feather(9.8, 196.2); feather(-9.6, 204.4);

  // === 11. STJERNEBILDENE 211–232 ===================================================
  // Rør alle stjernene i et bilde, så blir tegningen til noe. Men bare en stund
  box(4.6, 211.2, 5.0, 0.5, 'kork', 'papp');
  bilder.push({ id: 'sleiv', navn: 'The Ladle', stjerner: [stjerne(0.2, 213.8), stjerne(-3.6, 215.4), stjerne(-8.4, 216.0)], tid: 14, hold: 14, linjer: [[0.2, 213.8], [-3.6, 215.4], [-8.4, 216.0], [-9.0, 213.4], [-6.0, 213.4], [-5.4, 215.8]] });
  box(-7.4, 213.4, 3.0, 0.3, 'kork', 'lys', { knapp: 'sleiv', bro: true }); launchers.push({ id: 'sleiv', lyn: true, sleiv: true, x: -7.4, y: 213.4, box: [-8.9, 213.5, -5.9, 214.0], period: 1.6, vx: 0, vy: 15.4, knapp: 'sleiv' });
  box(-2.4, 221.6, 2.2, 0.5, 'kork', 'papp');
  bilder.push({ id: 'nokkel', navn: 'The Key', stjerner: [stjerne(1.8, 223.6), stjerne(5.4, 225.0), stjerne(9.0, 225.4)], tid: 12, hold: 12, linjer: [[1.8, 223.6], [5.4, 225.0], [9.0, 225.4], [9.6, 224.5], [8.8, 224.0], [8.2, 224.7], [9.0, 225.4]] });
  box(10.2, 227.0, 1.8, 0.5, 'kork', 'papp');
  box(-7.8, 230.2, 9.6, 0.4, 'blank', 'hvelv', { topp: true }); box(1.7, 230.2, 4.6, 0.4, 'blank', 'hvelv', { topp: true }); box(-1.8, 230.2, 2.4, 0.22, 'tre', 'raatten', { felle: true }); box(10.1, 230.2, 5.0, 0.4, 'blank', 'hvelv', { topp: true }); box(5.8, 230.15, 3.6, 0.28, 'tre', 'luke', { knapp: 'nokkel', luke: true });
  box(8.4, 217.4, 1.6, 0.6, 'gummi', 'sky');
  // Hemmelig 8: et lite, sort hull
  box(-9.9, 221.0, 1.3, 0.5, 'kork', 'papp'); const hull = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * 12.6, r = 0.9 * (1 - i / 30); hull.push([-10.6 + Math.cos(a) * r, 222.4 + Math.sin(a) * r]); }
  secrets.push({ id: 'hull', til: 232.7, mouth: [-11.4, 221.4, -10.1, 223.4], need: 'venstre', hold: 0.1, v: 14, hide: true, pts: [...hull, [-10.6, 222.4], [2.5, 233.4]], out: [2, 5] }); ting.push({ kind: 'hull', x: -10.6, y: 222.4 });
  feather(8.4, 221.6); feather(-9.4, 227.4);

  // === 12. BANEN 232–254 ============================================================
  // Hver klode trekker på deg, og ned er dit den nærmeste er
  box(3.0, 232.4, 4.6, 0.5, 'kork', 'papp');
  klode(-3.4, 236.4, 1.2, { farge: 0, rekk: 2.4 }); klode(3.4, 240.0, 1.0, { farge: 1, rekk: 2.2 }); knapp('k', 3.4, 241.0, 0.02, 0xffa34d, [[3.4, 240.9], [4.4, 242.2], [6.4, 244.0]], -0.9);
  klode(-5.6, 242.6, 0.55, { farge: 2, rekk: 1.6, motion: { kind: 'bane', dx: 2.6, dy: 1.4, period: 9 } });
  // Gåte: den store sover. Den trekker bare når noe ligger på knappen
  klode(7.0, 248.4, 1.3, { farge: 3, ring: true, trekk: 'k', rekk: 7.5 });
  klode(0.4, 250.4, 0.7, { farge: 4, rekk: 2.0, motion: { kind: 'bane', dx: 1.0, dy: 0.8, period: 7 } });
  feather(-9.2, 239.4); feather(10.0, 252.4);
  // Månen: en vugge med reiret i
  const M = [-4.2, 257.4], n = 9; for (let i = 0; i < n; i++) { const a = (q) => ((214 + (112 * q) / n) * Math.PI) / 180, t = (q) => 0.62 * Math.sin((q / n) * Math.PI) + 0.1, P = (q, r) => [M[0] + Math.cos(a(q)) * r, M[1] + Math.sin(a(q)) * r]; poly([P(i, 3.9 + t(i) * 0.5), P(i + 1, 3.9 + t(i + 1) * 0.5), P(i + 1, 3.9 - t(i + 1) * 0.5), P(i, 3.9 - t(i) * 0.5)], 'kork', 'skjult'); }
  ting.push({ kind: 'maane', x: M[0], y: M[1] });
  // Fristelsen. Rett til høyre for der du kommer opp. Vanskelig å la være
  L.lokk = { x: 10.2, y: 236.6, hard: { x: -10.4, y: 15, y0: 0, zone: 0 }, lett: { x: -5, y: 141, y0: 127.3, zone: 6 } };
  box(-4.2, 254.2, 2.6, 0.6, 'reir', 'reir');

  for (const y of [126.3, 147.2, 168.5, 189.6, 210.4, 231.5]) port(y, 'sky');
  // Månelys, lyn og lykter
  lamp(1, 133, 0.7, 0.8, 1, 0.9, 12); lamp(-2, 145, 0.7, 0.75, 1, 0.9, 12); lamp(0, 175, 1, 0.75, 0.9, 1.1, 12); lamp(5, 183, 0.8, 0.9, 1, 1, 11);
  lamp(-6, 195, 0.3, 1, 0.65, 1.3, 12); lamp(6, 204, 1, 0.45, 0.85, 1.3, 12); lamp(0, 217, 0.65, 0.7, 1, 1.2, 13); lamp(2, 226, 0.75, 0.65, 1, 1.2, 12); lamp(-2, 238, 1, 0.8, 0.6, 1.0, 12); lamp(2, 246, 0.8, 0.7, 1, 1.0, 12); lamp(-4.2, 256.4, 1, 0.86, 0.55, 1.6, 8);
  for (const l of L.lamps) if (l.y > 126) l.bare = true;
  return { snu, bobler, tagger, bilder, ting, lokk: L.lokk, lyn, gaas, kaktus, stjerne, klode, boble, pil };
}
