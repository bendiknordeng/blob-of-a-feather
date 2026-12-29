// Gjør banen om til geometri: spillflatene, tårnet, kulissene og de bevegelige delene.
import { Y } from './hoyde.js';
import { fuglMeshes, nakenMeshes } from './fugl.js';
import { Geo, M, hex, mix, rng } from './geo.js';

const C = {
  tre: hex(0xb9793f), treLys: hex(0xd49a58), treMork: hex(0x6b4326), rust: hex(0xb5582a), rustLys: hex(0xd9823f), messing: hex(0xd9a441), stein: hex(0x9a7f68),
  kald: hex(0x4e8ea6), kaldLys: hex(0x9fd0dc), kaldMork: hex(0x1d4a5e), rosa: hex(0xf0456f), rosaMork: hex(0x8c1d3f), svart: hex(0x16181c), stal: hex(0x7d868c),
  kork: hex(0xd9a76a), tegl: hex(0x8a4632), kveldstegl: hex(0x4b3a44), krem: hex(0xf2e2c0),
};
export { C };

const T0 = Y(66); // taket på tårnet
const F = 0.35, B = -1.15; // for- og bakkant på spillflatene

export function buildScene(level, text) {
  const g = new Geo(), t = new Geo(), R = rng(7), dyn = [], meshes = {};
  const mesh = (name, fn) => { const q = new Geo(); fn(q); meshes[name] = q; return name; };
  const bb = (s) => { const xs = s.verts.map((v) => v[0]), ys = s.verts.map((v) => v[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
  const label = (str, x, y, z, h, col, o = {}) => {
    const e = text(str, o.font); const w = h * e.aspect, r = o.rot || 0, c = Math.cos(r), s = Math.sin(r), ox = o.align === 'v' ? w / 2 : 0;
    const p = (a, b) => [x + ox + a * c - b * s, y + a * s + b * c, z];
    t.glow = o.glow ?? 0.3; t.quad(p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2), col, M.TEKST, [[e.u0, e.v1], [e.u1, e.v1], [e.u1, e.v0], [e.u0, e.v0]]); t.glow = 0;
  };

  let gulv0 = 0; const gammelt = () => { gulv0 = g.v.length; }, loft = () => { for (let i = gulv0; i < g.v.length; i += 14) g.v[i + 1] = Y(g.v[i + 1]); };

  // --- Spillflatene ---------------------------------------------------------------
  const plank = (s, col = C.tre) => { g.prism(s.verts, B, F, col, M.TRE, { bevel: 0.04 }); };
  const looks = {
    jord(s) { g.prism([[-60, -30], [60, -30], [60, 0], [-60, 0]], -46, 9, hex(0x4a4038), M.JORD, { bevel: 0.01 }); },
    madrass(s, b) {
      g.prism([[b.x0 + 0.05, b.y0], [b.x1 - 0.05, b.y0], [b.x1, b.y0 + 0.12], [b.x1, b.y1 - 0.1], [b.x1 - 0.12, b.y1], [b.x0 + 0.12, b.y1], [b.x0, b.y1 - 0.1], [b.x0, b.y0 + 0.12]], -1.6, 0.5, C.rosa, M.GUMMI, { bevel: 0.08 });
      for (let i = 0, n = Math.round(b.w / 0.4); i < n; i++) g.box(b.x0 + (i + 0.6) * (b.w / (n + 0.2)), b.cy, 0.5, 0.1, b.h - 0.12, 0.03, C.krem, M.MYK, { bevel: 0.01 });
      g.tube([[b.x0, b.y1 - 0.05, 0.47], [b.x1, b.y1 - 0.05, 0.47]], 0.035, C.krem, M.MYK);
    },
    trampoline(s, b) {
      g.prism([[b.x0 + 0.1, b.y0 + 0.04], [b.x1 - 0.1, b.y0 + 0.04], [b.x1 - 0.1, b.y1], [b.x0 + 0.1, b.y1]], -1.3, 0.3, C.rosa, M.GUMMI, { bevel: 0.05 });
      for (const z of [-1.4, 0.4]) g.tube([[b.x0, b.y1 - 0.06, z], [b.x1, b.y1 - 0.06, z]], 0.06, C.krem, M.MALT); for (const x of [b.x0, b.x1]) g.tube([[x, b.y1 - 0.06, -1.4], [x, b.y1 - 0.06, 0.4]], 0.06, C.krem, M.MALT);
      for (const x of [b.x0 + 0.05, b.x1 - 0.05]) for (const z of [-1.35, 0.35]) g.tube([[x, b.y1 - 0.1, z], [x, b.y1 - s.leg - 0.05, z]], 0.045, C.stal, M.STAL);
      for (let x = b.x0 + 0.12; x < b.x1 - 0.05; x += 0.17) g.tube([[x, b.y1 - 0.06, 0.4], [x + 0.03, b.y0 + 0.05, 0.31]], 0.02, C.stal, M.STAL, { sides: 5 });
    },
    paraply(s, b) {
      g.prism(s.verts, -1.3, 0.35, C.rosa, M.GUMMI, { bevel: 0.1 }); for (const k of [0.2, 0.5, 0.8]) g.tube([[b.cx + (k - 0.5) * 0.4, b.y1, 0.33], [b.x0 + b.w * k, b.y0 + 0.02, 0.39]], 0.035, C.krem, M.MYK);
      g.sphere(b.cx, b.y1 + 0.02, -0.4, 0.09, C.krem, M.MALT);
    },
    gjokur(s, b) {
      g.prism(s.verts, B, F, C.treMork, M.TRE, { bevel: 0.04 }); g.box(b.cx, b.y1 - 0.06, (B + F) / 2 + 0.04, b.w + 0.24, 0.14, F - B + 0.2, C.rust, M.TRE);
      g.cyl([b.cx, b.cy - 0.18, F], [b.cx, b.cy - 0.18, F + 0.05], 0.34, C.krem, M.MALT, { sides: 28 }); g.torus(b.cx, b.cy - 0.18, F + 0.04, 0.34, 0.04, C.messing, M.MESSING); g.box(b.cx, b.cy - 0.05, F + 0.07, 0.04, 0.26, 0.02, C.svart, M.MALT); g.box(b.cx + 0.08, b.cy - 0.18, F + 0.07, 0.18, 0.04, 0.02, C.svart, M.MALT);
      g.box(b.cx, b.cy + 0.36, F + 0.01, 0.4, 0.34, 0.03, C.svart, M.MALT);
      for (const x of [-0.25, 0.25]) { g.tube([[b.cx + x, b.y0, 0], [b.cx + x, b.y0 - 1.1 - x, 0]], 0.018, C.messing, M.MESSING, { sides: 5 }); g.sphere(b.cx + x, b.y0 - 1.25 - x, 0, 0.12, C.messing, M.MESSING, { sy: 1.9 }); }
    },
    kasse(s, b) {
      g.prism(s.verts, B, F - 0.05, C.treMork, M.TRE, { bevel: 0.02 });
      const n = Math.round(b.h / 0.34), h = b.h / n;
      for (let i = 0; i < n; i++) { g.seed = R(); g.box(b.cx, b.y0 + (i + 0.5) * h, F - 0.03, b.w - 0.04, h - 0.03, 0.08, mix(C.tre, C.treLys, R()), M.TRE, { bevel: 0.015 }); }
      for (const x of [b.x0 + 0.1, b.x1 - 0.1]) g.box(x, b.cy, F + 0.04, 0.18, b.h, 0.07, C.tre, M.TRE, { bevel: 0.015 });
      g.box(b.cx, b.y1 - 0.035, (B + F) / 2 + 0.05, b.w + 0.06, 0.11, F - B + 0.04, C.treLys, M.TRE, { bevel: 0.02 });
      label('FRAGILE', b.cx, b.cy, F + 0.03, 0.26, C.svart, { rot: -0.06 });
    },
    kjoleskap(s, b) {
      g.prism(s.verts, B, F, C.kaldLys, M.MALT, { bevel: 0.08 });
      g.box(b.cx, b.y0 + b.h * 0.66, F + 0.01, b.w - 0.08, 0.05, 0.02, C.kaldMork, M.MALT, { bevel: 0.005 });
      for (const y of [0.76, 0.5]) g.tube([[b.x0 + 0.22, b.y0 + b.h * y - 0.25, F], [b.x0 + 0.22, b.y0 + b.h * y - 0.22, F + 0.1], [b.x0 + 0.22, b.y0 + b.h * y + 0.22, F + 0.1], [b.x0 + 0.22, b.y0 + b.h * y + 0.25, F]], 0.03, C.stal, M.STAL);
    },
    container(s, b) {
      g.prism(s.verts, B - 0.5, F - 0.08, C.kald, M.MALT, { bevel: 0.03 });
      for (let x = b.x0 + 0.15; x < b.x1 - 0.05; x += 0.26) g.box(x, b.cy, F - 0.05, 0.13, b.h - 0.3, 0.1, C.kald, M.MALT, { bevel: 0.03 });
      for (const y of [b.y0 + 0.08, b.y1 - 0.08]) g.box(b.cx, y, F - 0.03, b.w, 0.16, 0.12, C.kaldMork, M.MALT, { bevel: 0.03 });
      label('UP IS THAT WAY ↑', b.cx - 0.3, b.cy, F + 0.08, 0.6, C.krem);
      for (const x of [b.x0 + 0.5, b.x1 - 0.5]) { g.box(x, b.y0 / 2, -2.0, 0.3, b.y0, 0.3, C.rust, M.RUST); }
      g.tube([[b.x0 + 0.5, 0, -2], [b.x1 - 0.5, b.y0, -2]], 0.06, C.rust, M.RUST); g.tube([[b.x1 - 0.5, 0, -2], [b.x0 + 0.5, b.y0, -2]], 0.06, C.rust, M.RUST);
    },
    vaskemaskin(s, b) {
      g.prism(s.verts, B, F, C.rustLys, M.RUST, { bevel: 0.06 });
      g.torus(b.cx, b.cy - 0.1, F, 0.52, 0.09, C.stal, M.STAL); g.cyl([b.cx, b.cy - 0.1, F - 0.1], [b.cx, b.cy - 0.1, F + 0.04], 0.46, hex(0x0a1820), M.GLASS, { sides: 28 });
      for (let i = 0; i < 3; i++) g.cyl([b.x0 + 0.4 + i * 0.3, b.y1 - 0.2, F], [b.x0 + 0.4 + i * 0.3, b.y1 - 0.2, F + 0.07], 0.08, C.krem, M.MALT);
    },
    bil(s, b) {
      const w = b.w;
      g.prism([[b.x0 - 0.5, b.y0 - 0.1], [b.x1 + 0.5, b.y0 - 0.1], [b.x1 + 0.6, b.y0 + 0.5], [b.x1, b.y0 + 0.62], [b.x0, b.y0 + 0.62], [b.x0 - 0.6, b.y0 + 0.5]], B - 0.4, F - 0.1, C.kald, M.MALT, { bevel: 0.08 });
      g.prism(s.verts, B - 0.3, F - 0.14, C.kald, M.MALT, { bevel: 0.08 });
      g.box(b.cx - w * 0.22, b.y1 - 0.28, F - 0.14, w * 0.36, 0.42, 0.04, hex(0x0b2430), M.GLASS); g.box(b.cx + w * 0.22, b.y1 - 0.28, F - 0.14, w * 0.36, 0.42, 0.04, hex(0x0b2430), M.GLASS);
      for (const x of [b.x0, b.x1]) { g.torus(x, b.y0 - 0.12, F - 0.15, 0.3, 0.13, C.svart, M.GUMMI); g.cyl([x, b.y0 - 0.12, F - 0.3], [x, b.y0 - 0.12, F - 0.08], 0.2, C.stal, M.RUST); }
      for (const q of [-0.5, 0.5]) g.tube([[b.cx + q, b.y0 - 2.2, -2.95], [b.cx + q, b.y0 - 0.4, -0.7]], 0.09, C.rust, M.RUST); g.box(b.cx, b.y0 - 0.35, -1.2, 1.6, 0.25, 2.2, C.rust, M.RUST);
    },
    list(s, b) { const k = { tre: [C.tre, M.TRE], rust: [C.rustLys, M.RUST], messing: [C.messing, M.MESSING], stein: [C.stein, M.MUR], kork: [C.kork, M.MYK] }[s.mat]; g.prism(s.verts, B - 0.06, F + 0.07, k[0], k[1], { bevel: 0.04 }); },
    planke(s, b) { plank(s, C.treLys); for (const x of [b.x0 + 0.2, b.x1 - 0.2]) { g.cyl([x, b.cy, F], [x, b.cy, F + 0.03], 0.04, C.svart, M.STAL); } if (b.y1 < 20) g.tube([[b.cx, b.y0, -0.6], [b.cx, b.y0 - 0.9, -3]], 0.07, C.rust, M.RUST); },
    hylle(s, b) { plank(s); for (const x of [b.x0 + 0.25, b.x1 - 0.25]) { g.prism([[x - 0.04, b.y0 - 0.7], [x + 0.04, b.y0 - 0.7], [x + 0.04, b.y0], [x - 0.04, b.y0]], -2.9, -2.7, C.rust, M.RUST); g.tube([[x, b.y0 - 0.65, -2.8], [x, b.y0, -0.4]], 0.045, C.rust, M.RUST); } jars(b); },
    benk(s, b) {
      g.box(b.cx, b.y1 - 0.1, (B + F) / 2, b.w, 0.2, F - B, C.treLys, M.TRE); g.prism([[b.x0 + 0.1, b.y0], [b.x1 - 0.1, b.y0], [b.x1 - 0.1, b.y1 - 0.2], [b.x0 + 0.1, b.y1 - 0.2]], B + 0.1, F - 0.12, C.treMork, M.TRE);
      for (let i = 0; i < 3; i++) { g.box(b.x0 + 0.45 + i * 0.65, b.cy + 0.15, F - 0.1, 0.55, 0.4, 0.06, C.tre, M.TRE); g.sphere(b.x0 + 0.45 + i * 0.65, b.cy + 0.15, F - 0.04, 0.045, C.messing, M.MESSING); }
    },
    ambolt(s, b) { g.prism(s.verts, B, F, C.stein, M.RUST, { bevel: 0.05 }); g.prism([[b.cx - 0.5, b.y0 - 0.6], [b.cx + 0.5, b.y0 - 0.6], [b.cx + 0.35, b.y0], [b.cx - 0.35, b.y0]], -2.6, -1.3, C.stein, M.RUST); },
    // Stålplate med varselstriper langs kanten
    staal(s, b) { g.prism(s.verts, B - 0.1, F, C.kaldMork, M.MALT, { bevel: 0.04 }); striper(b.x0 + 0.05, b.x1 - 0.05, b.y1 - 0.13, F + 0.005, 0.15); for (let x = b.x0 + 0.5; x < b.x1; x += 1.1) g.sphere(x, b.y0 + 0.12, F, 0.05, C.stal, M.STAL, { a: 8, b: 6 }); g.box(b.cx, b.y1 - 0.02, (B + F) / 2, b.w - 0.04, 0.05, F - B, mix(C.stal, C.kaldMork, 0.5), M.STAL); },
    // Transportbåndet: ruller i begge ender, og en kasse med lys på siden
    belte(s, b) {
      g.prism([[b.x0 + 0.25, b.y0 + 0.08], [b.x1 - 0.25, b.y0 + 0.08], [b.x1 - 0.25, b.y1 - 0.09], [b.x0 + 0.25, b.y1 - 0.09]], B, F - 0.08, C.kaldMork, M.MALT, { bevel: 0.03 });
      for (const y of [b.y1 - 0.045, b.y0 + 0.045]) g.box(b.cx, y, (B + F) / 2, b.w - 0.4, 0.09, F - B, C.svart, M.GUMMI);
      for (const x of [b.x0 + 0.25, b.x1 - 0.25]) { g.cyl([x, b.cy, B], [x, b.cy, F], b.h / 2, C.svart, M.GUMMI, { sides: 24 }); g.cyl([x, b.cy, F], [x, b.cy, F + 0.05], b.h / 2 - 0.09, C.stal, M.STAL, { sides: 20 }); }
      for (let x = b.x0 + 0.9; x < b.x1 - 0.6; x += 0.9) g.prism([[x, b.cy - 0.09], [x + 0.22, b.cy], [x, b.cy + 0.09], [x + 0.07, b.cy]], F - 0.08, F - 0.05, hex(0xffb03b), M.MALT, { bevel: 0.002 });
    },
    // Huset over stansene: en tung sylinder med manometer
    stansehus(s, b) {
      g.prism(s.verts, B + 0.05, F - 0.1, C.rust, M.MALT, { bevel: 0.1 }); g.cyl([b.cx, b.y0 + 0.5, F - 0.1], [b.cx, b.y0 + 0.5, F + 0.02], 0.34, C.krem, M.MALT, { sides: 28 }); g.torus(b.cx, b.y0 + 0.5, F, 0.34, 0.05, C.messing, M.MESSING);
      g.box(b.cx + 0.07, b.y0 + 0.57, F + 0.03, 0.04, 0.24, 0.02, C.svart, M.MALT, { rot: -40 }); for (const x of [b.x0 + 0.16, b.x1 - 0.16]) for (const y of [b.y0 + 0.2, b.y1 - 0.2]) g.sphere(x, y, F - 0.1, 0.07, C.stal, M.STAL, { a: 8, b: 6 });
    },
    dreiebenk(s, b) { g.prism(s.verts, B, F, C.kald, M.MALT, { bevel: 0.07 }); g.box(b.cx, b.y0 - 0.4, -1.8, b.w * 0.7, 0.9, 1.6, C.kaldMork, M.MALT); for (let i = 0; i < 4; i++) g.cyl([b.x0 + 0.4 + i * 0.5, b.cy, F], [b.x0 + 0.4 + i * 0.5, b.cy, F + 0.08], 0.11, i === 1 ? C.rosa : C.krem, M.MALT); g.box(b.x0 - 0.0, b.y0 + 0.2, -2.6, 0.2, 0.2, 1.6, C.rust, M.RUST); },
    gulv(s, b) { g.prism(s.verts, -3.2, F, C.kaldMork, M.MALT, { bevel: 0.04 }); for (let x = b.x0 + 0.4; x < b.x1; x += 0.8) g.sphere(x, b.cy, F, 0.055, C.stal, M.STAL, { a: 8, b: 6 }); g.box(b.cx, b.y1 + 0.05, -2, b.w, 0.18, 2.2, C.treMork, M.TRE); },
    brakett(s, b) { g.prism(s.verts, B, F, C.messing, M.MESSING, { bevel: 0.05 }); g.tube([[b.cx, b.y0, -0.5], [b.cx, b.y0 - 0.5, -1.6], [b.cx, b.y0 - 0.6, -3]], 0.08, C.messing, M.MESSING); for (const x of [b.x0 + 0.18, b.x1 - 0.18]) g.cyl([x, b.cy, F], [x, b.cy, F + 0.04], 0.06, C.svart, M.STAL); },
    tak(s) { g.prism(s.verts, -7, F + 0.1, hex(0x35657c), M.SKIFER, { bevel: 0.05 }); },
    pipe(s, b) { const lo = Math.max(b.y0 - 3.5, T0 + 0.42); g.prism([[b.x0, lo], [b.x1, lo], [b.x1, b.y1], [b.x0, b.y1]], B, F, C.kaldLys, M.MALT, { bevel: 0.06 }); for (let y = lo + 0.6; y < b.y1; y += 0.9) g.box(b.cx, y, (B + F) / 2, b.w + 0.1, 0.1, F - B + 0.1, C.kald, M.MALT); },
    pipestein(s, b) { g.prism(s.verts, B, F, C.tegl, M.MUR); g.box(b.cx, b.y1 - 0.06, (B + F) / 2, b.w + 0.02, 0.12, F - B + 0.1, C.stein, M.MUR); },
    tverrtre(s, b) { plank(s, C.treLys); stolpe(b.cx, b.cy, 0.42); g.tube([[b.cx, b.y0 - 1.2, -1.4], [b.x1 - 0.2, b.y0, -0.5]], 0.05, C.rust, M.RUST); for (const x of [b.x0 + 0.22, b.x1 - 0.22]) { g.cyl([x, b.y1, -0.9], [x, b.y1 + 0.22, -0.9], 0.07, C.kaldLys, M.GLASS); } },
    sky(s, b) { const W1 = s.mat === 'gummi' ? [1, 0.36, 0.5] : s.takt === 0 ? [1, 0.84, 0.46] : [1, 0.93, 0.86], W2 = s.mat === 'gummi' ? [1, 0.45, 0.58] : s.takt === 0 ? [1, 0.9, 0.6] : [1, 0.95, 0.9], rr = rng(Math.round(b.cx * 100)); for (let i = 0; i < 22; i++) { const a = rr(), r = 0.26 + 0.2 * rr(); g.sphere(b.x0 + 0.05 + a * (b.w - 0.1), b.y0 + 0.08 + rr() * 0.2, -0.75 + rr() * 0.85, r, W1, M.MYK, { sy: 0.7 }); } for (let i = 0; i < 9; i++) g.sphere(b.x0 + 0.16 + (i / 8) * (b.w - 0.32), b.y1 - 0.2, -0.45 + (i % 2) * 0.3, 0.27, W2, M.MYK, { sy: 0.74 }); g.prism(s.verts, -0.9, -0.3, W1, M.MYK, { bevel: 0.14 }); },
    reir(s, b) {
      const rr = rng(3);
      for (let i = 0; i < 170; i++) { const a = rr() * 6.28, y = b.y0 - 0.05 + rr() * 0.62, r = b.w * 0.45 + (y - b.y0) * 0.35 + rr() * 0.12, d = 0.5 + rr() * 0.4; g.tube([0, 0.5, 1].map((k) => { const q = a + k * d; return [b.cx + Math.cos(q) * r, y + (rr() - 0.5) * 0.14, -0.4 + Math.sin(q) * r * 0.62]; }), 0.028 + rr() * 0.02, mix(C.treMork, C.treLys, rr()), M.TRE, { sides: 5 }); }
      g.sphere(b.cx, b.cy, -0.4, b.w * 0.47, mix(C.treMork, C.svart, 0.4), M.TRE, { sy: 0.2, sz: 0.62 });
      
    },
    vegg() {},
    // Over skyene henger alt i snorer, som kulisser
    uvaer(s, b) { const rr = rng(Math.round(b.cx * 100 + b.y1)); for (let i = 0, n = Math.round(b.w * 9); i < n; i++) g.sphere(b.x0 + 0.1 + rr() * (b.w - 0.2), b.y1 - 0.34 - rr() * 0.3, -0.95 + rr() * 1.0, 0.24 + rr() * 0.2, mix(hex(0x8f97bd), hex(0x5c6390), rr()), M.MYK, { sy: 0.8, a: 14, b: 10 }); snor(b); },
    kobber(s, b) { g.prism(s.verts, B, F, hex(0xc8703c), M.MESSING, { bevel: 0.05 }); g.box(b.cx, b.y0 - 0.12, -0.4, b.w * 0.6, 0.22, 0.9, C.svart, M.MALT); g.tube([[b.x1 - 0.1, b.y1, -0.95], [b.x1 + 0.05, b.y1 + 1.9, -0.95]], 0.045, hex(0xc8703c), M.MESSING); g.sphere(b.x1 + 0.05, b.y1 + 2.0, -0.95, 0.13, C.messing, M.MESSING); for (const x of [-0.45, 0, 0.45]) g.torus(b.cx + x, b.y0 - 0.12, 0.07, 0.09, 0.03, C.messing, M.MESSING, { n: 14, k: 6 }); snor(b); },
    emalje(s, b) { g.prism(s.verts, B, F, hex(0xe9e2d2), M.MALT, { bevel: 0.1 }); g.box(b.cx, b.y1 - 0.13, F + 0.01, b.w - 0.1, 0.09, 0.03, hex(0x3b78b8), M.MALT); for (let x = b.x0 + 0.3; x < b.x1 - 0.1; x += 0.5) g.sphere(x, b.y0 + 0.14, F, 0.05, hex(0x3b78b8), M.MALT, { a: 8, b: 6 }); snor(b); },
    glass(s, b) { g.prism(s.verts, B, F, hex(0x6fb4d8), M.GLASS, { bevel: 0.06 }); for (const x of [Math.max(b.x0, -11.6) + 0.06, Math.min(b.x1, 11.6) - 0.06]) g.box(x, b.cy, -0.4, 0.14, b.h + 0.14, F - B + 0.14, C.messing, M.MESSING); g.box(b.cx, b.y1 - 0.03, F, b.w, 0.05, 0.05, [0.8, 0.95, 1], M.MALT); },
    rim(s, b) { g.prism(s.verts, B, F, hex(0x6f8fae), M.SKIFER, { bevel: 0.06 }); const rr = rng(Math.round(b.cx * 50 + b.y1)); for (const [y, d] of [[b.y1, 1], [b.y0, -1]]) for (let x = b.x0 + 0.15; x < b.x1 - 0.1; x += 0.22 + rr() * 0.3) { const l = 0.08 + rr() * rr() * 0.42; g.tube([[x, y - d * 0.05, 0.05 - rr() * 0.12], [x, y + d * (d > 0 ? 0.03 : l), 0.05]], (k) => 0.06 * (1 - k * 0.85), hex(0xcfeaf6), M.GLASS, { sides: 6 }); } if (b.y1 < Y(205)) snor(b); },
    istapp(s, b) { const rr = rng(8); g.prism(s.verts, B, F, hex(0x9fd0e6), M.GLASS, { bevel: 0.12 }); for (let y = b.y0 + 0.3; y < b.y1; y += 0.5) g.box(b.cx + (rr() - 0.5) * 0.1, y, F, b.w * 0.8, 0.3, 0.08, hex(0xc8ecf8), M.GLASS, { rot: (rr() - 0.5) * 16, bevel: 0.05 }); },
    papp(s, b) { g.prism(s.verts, B, F, hex(0x3a3f86), M.MYK, { bevel: 0.05 }); g.box(b.cx, b.y1 - 0.03, -0.4, b.w, 0.07, F - B + 0.04, hex(0xe9c46a), M.MESSING); stjerner(b, F + 0.01, Math.round(b.w * 1.6)); snor(b); },
    hvelv(s, b) { g.prism(s.verts, -3, F, hex(0x23265c), M.MYK, { bevel: 0.05 }); g.box(b.cx, b.y0 + 0.03, F, b.w, 0.06, 0.05, hex(0xe9c46a), M.MESSING); stjerner(b, F + 0.01, Math.round(b.w * 1.4)); },
    lys(s, b) { g.prism([[b.x0, b.y1], [b.x0 + 0.5, b.y0], [b.x1 - 0.5, b.y0], [b.x1, b.y1]], -0.8, 0.0, [1, 0.9, 0.55], M.LYS, { bevel: 0.03 }); },
    klode() {},
    // Alt som åpner og lukker seg
    sjalusi(s, b) { for (let y = b.y0 + 0.2; y < b.y1; y += 0.4) { g.seed = R(); g.box(b.cx, y, (B + F) / 2, b.w, 0.36, F - B, C.stal, M.MALT, { bevel: 0.05 }); } g.box(b.cx, b.y0 + 0.12, (B + F) / 2, b.w + 0.1, 0.24, F - B + 0.1, hex(s.knapp === 'e' ? 0xe8527a : 0x35c9b0), M.MALT, { bevel: 0.03 }); },
    luke(s, b) { for (let i = 0, n = 9; i < n; i++) { g.seed = R(); g.box(b.x0 + ((i + 0.5) * b.w) / n, b.cy, (B + F) / 2, b.w / n - 0.04, b.h, F - B, mix(C.tre, C.treMork, R() * 0.6), M.TRE, { bevel: 0.03 }); } for (const z of [B + 0.2, F - 0.1]) g.tube([[b.x0, b.y0 - 0.04, z], [b.x1, b.y0 - 0.04, z]], 0.05, C.rust, M.RUST); g.box(b.cx, b.cy, F + 0.03, b.w, 0.1, 0.05, hex(0xff9a3c), M.MALT, { bevel: 0.01 }); },
    // Råtne bord: skjeve, sprukne og med luft imellom. Ser du det, er det din egen feil
    raatten(s, b) { const rr = rng(Math.round(b.cx * 90 + b.y1)), n = Math.max(3, Math.round(b.w / 0.42)), w = b.w / n; for (let i = 0; i < n; i++) { const x = b.x0 + (i + 0.5) * w, d = rr() * 0.12, l = 0.25 + rr() * 0.35; g.seed = rr(); g.box(x, b.cy - d * 0.5, B + l + (F - B - l) / 2 - rr() * 0.2, w * (0.62 + rr() * 0.22), b.h * 0.8, F - B - l, mix(hex(0xb7a07c), hex(0x6d6a52), rr()), M.TRE, { rot: (rr() - 0.5) * 13, bevel: 0.02 }); if (rr() < 0.5) g.box(x + (rr() - 0.5) * 0.1, b.y1 - 0.02, F - 0.25, 0.03, 0.06, 0.5, C.svart, M.MALT, { rot: (rr() - 0.5) * 30, bevel: 0.002 }); }
      g.tube([[b.x0, b.y0 + 0.03, -0.75], [b.cx, b.y0 - 0.07, -0.75], [b.x1, b.y0 + 0.03, -0.75]], 0.035, C.rust, M.RUST, { sides: 6 }); for (const x of [b.x0 + 0.12, b.x1 - 0.12]) g.sphere(x, b.cy, F + 0.02, 0.05, C.rust, M.RUST, { a: 8, b: 6 }); },
    sjakt(s, b) { g.prism(s.verts, B, F, C.kaldMork, M.MALT, { bevel: 0.04 }); for (let y = b.y0 + 0.4; y < b.y1; y += 0.8) g.sphere(b.cx, y, F, 0.045, C.messing, M.MESSING, { a: 8, b: 6 }); },
    plate(s, b) {
      const sol = !s.takt, c = sol ? hex(0xf2b632) : hex(0x5f86d8), lys = sol ? hex(0xffe9a6) : hex(0xdfe8ff), n = Math.max(1, Math.round(b.w / 1.5));
      g.prism(s.verts, B, F, c, M.MALT, { bevel: 0.05 }); g.box(b.cx, b.y1 - 0.02, (B + F) / 2, b.w - 0.1, 0.05, F - B - 0.1, lys, M.MALT, { bevel: 0.01 });
      for (let k = 0; k < n; k++) { const x = b.cx + (k - (n - 1) / 2) * 1.5, y = b.cy - 0.02, z = F + 0.02; g.cyl([x, y, F - 0.05], [x, y, z + 0.03], 0.24, sol ? lys : hex(0x24345c), M.MALT, { sides: 24 });
        if (sol) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; g.box(x + Math.cos(a) * 0.35, y + Math.sin(a) * 0.35, z, 0.12, 0.05, 0.04, lys, M.MALT, { rot: (a * 180) / Math.PI, bevel: 0.01 }); }
        else { g.sphere(x - 0.03, y, z + 0.03, 0.17, lys, M.MALT, { sz: 0.25 }); g.sphere(x + 0.06, y + 0.04, z + 0.06, 0.145, hex(0x24345c), M.MALT, { sz: 0.25 }); } }
    },
nett(s, b) { for (const z of [-1.0, -0.62]) g.tube([[b.x0, b.cy, z], [b.x1, b.cy, z]], 0.06, C.krem, M.MYK, { sides: 6 }); for (let x = b.x0; x < b.x1; x += 0.46) g.tube([[x, b.cy + 0.02, -1.0], [x + 0.23, b.cy - 0.05, -0.62]], 0.03, C.krem, M.MYK, { sides: 5 }); },
    portalpipe(s, b) { g.prism([[b.x0, s.fot ?? T0 + 0.42], [b.x1, s.fot ?? T0 + 0.42], [b.x1, b.y1], [b.x0, b.y1]], B, F, C.tegl, M.MUR, { bevel: 0.04 }); g.box(b.cx, b.y1 - 0.1, (B + F) / 2, b.w + 0.2, 0.2, F - B + 0.2, C.stein, M.MUR, { bevel: 0.03 }); },
    skylag(s, b) { const rr = rng(200 + s.takt), W1 = s.takt ? hex(0x9fb4f2) : [1, 0.86, 0.5]; for (let i = 0; i < 170; i++) g.sphere(b.x0 + ((i + rr()) / 170) * b.w, b.y0 + 0.12 + rr() * 0.12, -1.0 + rr() * 1.15, 0.26 + rr() * 0.2, W1, M.MYK, { sy: 0.6, a: 12, b: 8 }); },
    skjult() {},
  };
  function striper(x0, x1, y, z, h) { g.box((x0 + x1) / 2, y, z, x1 - x0, h, 0.02, C.svart, M.MALT); for (let x = x0; x < x1 - h; x += h * 2.4) g.prism([[x, y - h / 2], [x + h * 1.1, y - h / 2], [Math.min(x1, x + h * 2), y + h / 2], [x + h * 0.9, y + h / 2]], z, z + 0.015, hex(0xf0b429), M.MALT, { bevel: 0.001 }); }
  // Alt som henger, henger i noe: første tak rett over. Er det bare himmel der, går snora langt ut av bildet
  function takOver(x, y) {
    let ut = null; for (const s of level.shapes) { if (!s.verts || s.motion || s.gate !== undefined || s.knapp || s.luke || s.mat === 'gummi' || ['skjult', 'vegg', 'klode', 'lys'].includes(s.look)) continue;
      const X = s.verts.map((v) => v[0]), y0 = Math.min(...s.verts.map((v) => v[1])); if (x > Math.min(...X) + 0.1 && x < Math.max(...X) - 0.1 && y0 > y + 0.2 && (!ut || y0 < ut.y)) ut = { y: y0, sky: s.look === 'uvaer' || s.look === 'sky' }; }
    return ut;
  }
  // En stolpe står på det nærmeste under seg, ikke helt nede på taket
  function fot(x, y) { let u = T0; for (const s of level.shapes) { if (!s.verts || s.motion || s.gate !== undefined || s.knapp || s.luke || s.felle || s.rist || s.takt !== undefined || s.mat === 'gummi' || ['skjult', 'vegg', 'klode', 'lys', 'tverrtre'].includes(s.look)) continue; const X = s.verts.map((v) => v[0]), y1 = Math.max(...s.verts.map((v) => v[1])); if (x > Math.min(...X) - 0.1 && x < Math.max(...X) + 0.1 && y1 < y - 0.5 && y1 > u) u = y1; } return u - 0.2; }
  const stolpe = (x, y, w, z = -1.5) => { const u = fot(x, y); g.box(x, (y + u) / 2, z, w, y - u, w, C.treMork, M.TRE); };
  function heng(x, y, z) {
    const t = takOver(x, y), topp = t ? t.y + (t.sky ? 0.25 : -0.12) : y + 60; g.tube([[x, y, z], [x, topp, z]], 0.012, [0.75, 0.74, 0.7], M.MYK, { sides: 4, caps: false });
    if (t && !t.sky) { g.torus(x, t.y - 0.1, z, 0.055, 0.016, C.messing, M.MESSING, { n: 14, k: 6 }); g.box(x, t.y - 0.02, z, 0.2, 0.05, 0.16, C.messing, M.MESSING); }
  }
  function snor(b) { if (b.x0 < -12 || b.x1 > 12) return; for (const x of [b.x0 + b.w * 0.18, b.x1 - b.w * 0.18]) heng(x, b.y1 - 0.1, -1.0); }
  function stjerne(m, x, y, z, r, col, mt = M.LYS, d = 0.03) { const v = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }); for (let i = 0; i < 5; i++) { const a = v[(i * 2 + 9) % 10], b2 = v[i * 2], c = v[i * 2 + 1]; m.prism([[x, y], a, b2, c], z - d, z + d, col, mt, { bevel: 0.004 }); } }
  function stjerner(b, z, n) { const rr = rng(Math.round(b.cx * 31 + b.y1)); for (let i = 0; i < n; i++) stjerne(g, b.x0 + 0.2 + rr() * (b.w - 0.4), b.y0 + 0.1 + rr() * (b.h - 0.24), z, 0.05 + rr() * 0.05, hex(0xf3d98a), M.MALT, 0.01); }
  const jars = (b) => { const rr = rng(Math.round(b.cx * 77 + b.cy)); for (let x = b.x0 + 0.3; x < b.x1 - 0.2; x += 0.3 + rr() * 0.3) { const h = 0.2 + rr() * 0.4; g.cyl([x, b.y1, -1.0 - rr() * 0.1], [x, b.y1 + h, -1.05], 0.07 + rr() * 0.06, mix(C.rust, C.kaldMork, rr()), rr() < 0.5 ? M.RUST : M.MALT); } };

  // Rosa ting løftes ut som egne deler, så de kan klemmes og svaie
  const lift = (s, v0, i0) => {
    const q = new Geo(), W = 14, b = s.verts ? bb(s) : { cx: s.x, y0: s.y }; q.v = g.v.splice(v0); q.i = g.i.splice(i0).map((i) => i - v0 / W);
    for (let i = 0; i < q.v.length; i += W) { q.v[i] -= b.cx; q.v[i + 1] -= b.y0; } meshes[(s.mat === 'gummi' ? 'gummi' : 'dev') + s.id] = q; s.pivot = [b.cx, b.y0];
  };
  // Klodene: skrapt sammen av ting vi kjenner. Fargen er bare hatten på dem
  const planet = (s, name) => mesh(name, (m) => {
    const rr = rng(60 + s.farge), P = [[0xc8785a, 0x8a4a3c], [0x59a89c, 0x2f6a66], [0xd8cdb8, 0xa89a86], [0x7c62b8, 0x4c3a86], [0xe8b04a, 0xa8742c]][s.farge].map(hex); m.sphere(0, 0, -0.35, s.r, P[0], M.MYK, { a: 40, b: 28 });
    for (let i = 0; i < 16; i++) { const a = rr() * 6.283, b = rr() * 1.9 - 0.75, c = Math.sqrt(Math.max(0, 1 - Math.min(1, b * b))), q = s.r * (0.1 + rr() * 0.14), n = [Math.cos(a) * c, Math.sin(a) * c, b]; m.sphere(n[0] * (s.r - q * 0.62), n[1] * (s.r - q * 0.62), -0.35 + n[2] * (s.r - q * 0.62), q, P[1], M.MYK, { a: 14, b: 10 }); }
    if (s.ring) for (const [r, w, c] of [[1.55, 0.07, 0xe9c46a], [1.8, 0.05, 0xd8cdb8]]) { const f = m.v.length; m.torus(0, 0, 0, s.r * r, w, hex(c), M.MALT, { n: 60, k: 8 }); for (let i = f; i < m.v.length; i += 14) { const y = m.v[i + 1], z = m.v[i + 2]; m.v[i + 1] = y * 0.3 + z; m.v[i + 2] = -y * 0.95 - 0.35; const ny = m.v[i + 4], nz = m.v[i + 5]; m.v[i + 4] = ny * 0.3 + nz; m.v[i + 5] = -ny * 0.95; } }
  });
  for (const [k, s] of level.shapes.entries()) {
    if (s.planet) { s.id = k; planet(s, 'klode' + k); continue; } g.seed = R(); s.id = k; const v0 = g.v.length, i0 = g.i.length;
    if (s.verts) looks[s.look](s, bb(s));
    else if (s.look === 'dekk') { g.torus(s.x, s.y, -0.35, s.r * 0.66, s.r * 0.34, C.rosaMork, M.GUMMI, { sz: 1.5 }); g.torus(s.x, s.y, 0.0, s.r * 0.7, s.r * 0.12, C.rosa, M.GUMMI); g.cyl([s.x, s.y, -0.8], [s.x, s.y, -0.2], s.r * 0.36, C.rust, M.RUST); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.box(s.x + Math.cos(a) * s.r * 0.97, s.y + Math.sin(a) * s.r * 0.97, -0.35, 0.06, s.r * 0.14, 0.9, C.rosa, M.GUMMI, { rot: (a * 180) / Math.PI, bevel: 0.01 }); } }
    else if (s.look === 'ball') { g.sphere(s.x, s.y, -0.2, s.r, C.rosa, M.GUMMI, { a: 32, b: 20 }); g.torus(s.x, s.y, -0.2, s.r * 0.985, 0.03, C.krem, M.GUMMI); g.cyl([s.x, s.y, -3], [s.x, s.y, -0.6], 0.07, C.rust, M.RUST); }
    if (s.mat === 'gummi' || s.knapp !== undefined || s.takt !== undefined || s.rist || s.smell || s.felle) lift(s, v0, i0);
    if (s.pole) { const b = bb(s); g.box(b.cx, (b.y0 + s.pole) / 2, -1.5, 0.4, b.y0 - s.pole, 0.4, C.treMork, M.TRE); g.box(b.cx, b.y0 - 0.1, -0.7, b.w, 0.16, 1.8, C.tre, M.TRE); }
    if (s.look === 'paraply') { const b = bb(s); g.tube([[b.cx, b.y0 + 0.2, -0.4], [b.cx, b.y0 - 2.9, -0.4], [b.cx + 0.12, b.y0 - 3.1, -0.4], [b.cx + 0.3, b.y0 - 2.95, -0.4]], 0.05, C.stal, M.STAL); g.tube([[b.cx, b.y0 - 2, -0.4], [b.cx - 0.6, b.y0 - 5, -1.6]], 0.06, C.treMork, M.TRE); }
  }
  // Knapper med kabel, så du kan følge med øynene hva de styrer
  for (const k of level.buttons) {
    const c = hex(k.farge), y = k.y - 0.26; g.box(k.x, y + 0.03, -0.35, 1.15, 0.08, 0.95, C.svart, M.MALT, { bevel: 0.02 });
    if (k.kabel.length) g.tube(k.kabel.map((p) => [p[0], p[1], k.z]), 0.045, C.svart, M.MALT, { sides: 6 }); k.lys = [];
    let left = 0.5; for (let i = 1; i < k.kabel.length; i++) { const a = k.kabel[i - 1], q = k.kabel[i], l = Math.hypot(q[0] - a[0], q[1] - a[1]); let d = left; for (; d < l; d += 0.75) k.lys.push([a[0] + ((q[0] - a[0]) * d) / l, a[1] + ((q[1] - a[1]) * d) / l]); left = d - l; }
    mesh('knapp' + k.id, (m) => { m.box(0, 0.1, 0, 0.92, 0.2, 0.74, c, M.MALT, { bevel: 0.05 }); });
  }
  for (const v of level.fans) if (!v.varm) { g.box(v.x, v.y + 0.12, -0.4, v.w + 0.2, 0.1, 1.5, C.svart, M.STAL); for (const z of [-1.15, 0.35]) g.torus(v.x, v.y + 0.3, z, 0.01, 0.01, C.svart, M.STAL, { n: 3, k: 3 }); for (const x of [-1, 1]) g.box(v.x + x * (v.w / 2 + 0.05), v.y + 0.25, -0.4, 0.14, 0.5, 1.6, C.kald, M.MALT, { bevel: 0.03 }); if (v.y > T0) { stolpe(v.x, v.y, 0.42); g.box(v.x, v.y - 0.35, -0.6, v.w * 0.8, 0.8, 1.0, C.kald, M.MALT, { bevel: 0.06 }); } }
  mesh('rotor', (m) => { m.cyl([0, -0.06, 0], [0, 0.14, 0], 0.13, C.messing, M.MESSING); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832, c = Math.cos(a), s = Math.sin(a), p = (r, w, y) => [c * r - s * w, y, s * r + c * w]; m.quad(p(0.1, -0.12, 0), p(1, -0.2, -0.05), p(1, 0.2, 0.09), p(0.1, 0.12, 0.05), C.rosa.map((v, k) => [0.75, 0.78, 0.8][k]), M.STAL); } });
  // Portalene: en lysende virvel i munningen. Den øverste pipa kan vippe
  mesh('virvel', (m) => { for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 22; i++) { const u = i / 22, a = k * 2.0944 + u * 4.6, r = 0.98 * (1 - u * 0.93); pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.02 + u * 0.05]); } m.tube(pts, (u) => 0.085 * (1 - u * 0.75), [1, 1, 1], M.LYS, { sides: 6 }); } });
  mesh('virvelbunn', (m) => { m.cyl([0, 0, -0.03], [0, 0, 0], 0.98, [1, 1, 1], M.LYS, { sides: 36 }); });
  mesh('virvelring', (m) => { m.torus(0, 0, 0, 1.04, 0.09, [1, 1, 1], M.LYS, { n: 40, k: 8 }); });
  mesh('munning', (m) => { m.prism([[-1.7, -0.8], [0, -0.92], [0, 0.92], [-1.7, 0.8]], B, F, C.tegl, M.MUR, { bevel: 0.05 }); m.prism([[-0.2, -1.04], [0.02, -1.04], [0.02, 1.04], [-0.2, 1.04]], B - 0.1, F + 0.1, C.stein, M.MUR, { bevel: 0.03 }); m.cyl([-1.6, 0, B], [-1.6, 0, F + 0.05], 0.8, C.kald, M.MALT, { sides: 30 }); m.cyl([-1.6, 0, F], [-1.6, 0, F + 0.12], 0.2, C.messing, M.MESSING); });
  for (const p of level.portals) if (p.knapp !== undefined) g.box(p.x - 1.5, (p.y + (p.fot ?? T0)) / 2, -1.6, 0.9, p.y - (p.fot ?? T0), 0.8, C.tegl, M.MUR);
  // Lukkede øyne til halvparten som sover
  mesh('sover', (m) => { m.tube(Array.from({ length: 9 }, (_, i) => { const u = (i / 8) * 2 - 1; return [u * 0.06, 0.03 * u * u, 0]; }), 0.012, [0.018, 0.02, 0.022], M.GUMMI, { sides: 6 }); });
  gammelt();
  // --- Hemmelighetene ser ut som alt det andre: rister og skap som stort sett ikke gjør noe
  for (const [x, y] of [[-10.4, 30.6], [-10.2, 38.8], [10, 27.4], [9.9, 37.2], [-10.2, 47.4], [10, 54.6], [-10.1, 61.8], [9.8, 14.2]]) { g.box(x, y, -2.95, 0.95, 1.15, 0.12, C.kaldMork, M.MALT, { bevel: 0.03 }); for (let i = 0; i < 5; i++) g.box(x, y - 0.4 + i * 0.2, -2.87, 0.75, 0.08, 0.05, C.svart, M.STAL); }
  for (const [x, y] of [[-9.7, 89.2], [10.5, 86.6], [-10.6, 101.2]]) { g.box(x, (y + 64) / 2, -1.3, 0.34, y - 64, 0.34, C.treMork, M.TRE); g.box(x, y, -0.55, 0.8, 1.0, 0.7, C.kald, M.MALT, { bevel: 0.05 }); g.box(x, y, -0.18, 0.62, 0.8, 0.04, C.kaldMork, M.MALT); g.sphere(x + 0.22, y, -0.14, 0.04, C.messing, M.MESSING); }

  loft();
  // Månen er en vugge av papp med reiret i, og den henger i en snor som alt annet her oppe
  for (const q of level.ting) if (q.kind === 'maane') {
    const n = 44, U = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, a = ((205 + 130 * u) * Math.PI) / 180, w = 0.78 * Math.sin(u * Math.PI) ** 0.8 + 0.02; U.push([q.x + Math.cos(a) * (3.9 + w * 0.62), q.y + Math.sin(a) * (3.9 + w * 0.62)]); I.push([q.x + Math.cos(a) * (3.9 - w * 0.42), q.y + Math.sin(a) * (3.9 - w * 0.42)]); }
    g.glow = 0.34; for (let i = 0; i < n; i++) g.prism([U[i], U[i + 1], I[i + 1], I[i]], -1.35, 0.3, hex(0xffe3a0), M.MYK, { bevel: 0.001 }); g.glow = 0.12;
    const rr = rng(12); for (let i = 0; i < 12; i++) { const u = 0.16 + rr() * 0.68, a = ((205 + 130 * u) * Math.PI) / 180, r = 4.0 + (rr() - 0.4) * 0.4; g.cyl([q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 0.28], [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 0.32], 0.05 + rr() * 0.13, hex(0xe8bf72), M.MYK, { sides: 18 }); } g.glow = 0;
    for (const i of [2, n - 2]) g.tube([[U[i][0], U[i][1], -0.5], [q.x, q.y + 6, -0.8], [q.x, q.y + 60, -1.2]], 0.022, C.krem, M.MYK, { sides: 5, caps: false });
  }
  // Gjess, bobler, kaktus, stjerner og alt det andre der oppe
  mesh('gaas', (m) => { const W = hex(0xf2ead8), G = hex(0x9a8f80); m.sphere(0, -0.42, -0.1, 0.46, W, M.MYK, { sx: 1.5, sy: 0.78, a: 24, b: 16 }); m.tube([[-0.5, -0.42, -0.1], [-0.95, -0.3, -0.1]], (k) => 0.26 - 0.18 * k, G, M.MYK); m.tube([[0.48, -0.36, -0.1], [0.82, -0.2, -0.1], [1.0, 0.12, -0.08], [1.12, 0.34, -0.06]], (k) => 0.2 - 0.07 * k, W, M.MYK); m.sphere(1.18, 0.4, -0.06, 0.16, W, M.MYK, { a: 16, b: 12 }); m.tube([[1.28, 0.38, -0.06], [1.54, 0.32, -0.06]], (k) => 0.075 - 0.05 * k, hex(0xf08a32), M.MALT); for (const z of [-0.2, 0.08]) m.sphere(1.25, 0.45, z, 0.028, C.svart, M.GUMMI, { a: 8, b: 6 }); m.torus(0.92, 0.0, -0.09, 0.14, 0.03, C.rosa, M.MYK, { n: 18, k: 6 }); });
  mesh('gaasving', (m) => { for (let i = 0; i < 9; i++) { const u = i / 8; m.tube([[0.3 - u * 0.5, 0, 0], [0.24 - u * 0.75, 0.02, 0.5 + (1 - u) * 0.5], [0.05 - u * 1.0, 0, 0.8 + (1 - u) * 0.75]], (k) => 0.1 * (1 - k * 0.6), i > 5 ? hex(0x9a8f80) : hex(0xf2ead8), M.MYK, { sides: 6 }); } });
  mesh('boble', (m) => m.sphere(0, 0, 0, 1, [1, 1, 1], M.GLASS, { a: 32, b: 22 })); mesh('bobleglans', (m) => { m.tube(Array.from({ length: 10 }, (_, i) => { const a = 1.9 + i * 0.11; return [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.45]; }), (k) => 0.055 * Math.sin(Math.PI * (0.08 + 0.84 * k)), [1, 1, 1], M.LYS, { sides: 6 }); m.sphere(0.5, -0.5, 0.55, 0.05, [1, 1, 1], M.LYS, { a: 8, b: 6 }); });
  mesh('kaktus', (m) => { const G = hex(0x4f8a4a), L = hex(0x8fc27a); m.tube([[0, -0.45, -0.1], [0, 0.36, -0.1]], 0.23, G, M.MYK); m.sphere(0, 0.36, -0.1, 0.23, G, M.MYK); for (const s of [-1, 1]) { m.tube([[s * 0.15, -0.1 + s * 0.08, -0.1], [s * 0.42, -0.08 + s * 0.08, -0.1], [s * 0.44, 0.22 + s * 0.08, -0.1]], 0.1, G, M.MYK); m.sphere(s * 0.44, 0.24 + s * 0.08, -0.1, 0.1, G, M.MYK, { a: 12, b: 8 }); } for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -0.4 + (i / 26) * 0.9; m.tube([[Math.cos(a) * 0.2, y, -0.1 + Math.sin(a) * 0.2], [Math.cos(a) * 0.36, y + 0.03, -0.1 + Math.sin(a) * 0.36]], 0.009, L, M.MYK, { sides: 3 }); } m.sphere(0.05, 0.62, -0.05, 0.1, C.rosa, M.MYK, { a: 12, b: 8, sy: 0.7 }); m.tube([[0, -0.78, -0.1], [0, -0.46, -0.1]], (k) => 0.2 + 0.08 * k, C.tegl, M.MUR, { sides: 18 }); });
  mesh('blaser', (m) => { m.box(0, -0.2, -0.4, 0.9, 0.4, 0.8, hex(0x3b78b8), M.MALT, { bevel: 0.08 }); m.tube([[0, 0, -0.35], [0, 0.35, -0.35]], (k) => 0.12 + 0.2 * k, C.messing, M.MESSING, { sides: 18, caps: false }); m.torus(0.28, -0.2, 0.02, 0.1, 0.025, C.krem, M.MALT, { n: 16, k: 6 }); m.tube([[0, -0.4, -0.45], [0, -0.75, -0.5]], (k) => 0.05 * (1 - k), C.stal, M.STAL); });
  for (const q of level.ting) if (q.kind === 'blaser') heng(q.x + 0.3, q.y - 0.02, -0.6);
  // Kaktusene: en i ro henger i en krok, en som går opp og ned har trinse, og en som går bortover har skinne
  mesh('snorbit', (m) => m.tube([[0, 0, 0], [0, 1, 0]], 0.012, C.krem, M.MYK, { sides: 4, caps: false })); mesh('snorbak', (m) => m.tube([[0, 0, -0.1], [0, 1, -0.95]], 0.012, C.krem, M.MYK, { sides: 4, caps: false }));
  mesh('trinse', (m) => { m.torus(0, 0, 0, 0.09, 0.028, C.messing, M.MESSING, { n: 18, k: 6 }); m.cyl([0, 0, -0.04], [0, 0, 0.04], 0.035, C.stal, M.STAL); });
  for (const q of level.tagger) {
    const o = q.motion, dx = o?.dx || 0, dy = o?.dy || 0, y = Math.max(q.y, q.y + dy) + 0.6;
    if (dx) { const a = Math.min(q.x, q.x + dx) - 0.4, b = Math.max(q.x, q.x + dx) + 0.4, r = Math.min(takOver(a, y)?.y ?? y + 5, takOver(b, y)?.y ?? y + 5) - 0.45; q.heng = { y: r, skinne: true }; g.tube([[a, r, -0.95], [b, r, -0.95]], 0.035, C.messing, M.MESSING, { sides: 8 }); for (const x of [a, b]) { g.sphere(x, r, -0.95, 0.07, C.messing, M.MESSING, { a: 12, b: 8 }); heng(x, r, -0.95); } }
    else { const t = takOver(q.x, y - 0.2), r = t ? t.y - (dy ? 0.14 : 0.1) : y + 40; q.heng = { x: q.x, y: r, trinse: !!dy }; if (t) { g.box(q.x, t.y - 0.02, -0.1, 0.24, 0.05, 0.18, C.messing, M.MESSING); if (!dy) g.torus(q.x, r, -0.1, 0.055, 0.016, C.messing, M.MESSING, { n: 14, k: 6 }); } }
  }
  mesh('postkasse', (m) => { m.box(0, 0.42, -0.85, 0.8, 0.84, 0.5, hex(0xd2402c), M.MALT, { bevel: 0.12 }); m.box(0, 0.6, -0.58, 0.5, 0.07, 0.04, C.svart, M.MALT); });
  mesh('stjerne', (m) => stjerne(m, 0, 0, 0, 0.42, [1, 1, 1], M.LYS, 0.07));
  mesh('romfarer', (m) => { const W = hex(0xe9e6df); m.sphere(0, 0.62, 0, 0.36, W, M.MALT); m.sphere(0.02, 0.62, 0.16, 0.27, hex(0x1a2230), M.STAL); m.box(0, 0, 0, 0.62, 0.72, 0.42, W, M.MYK, { bevel: 0.14 }); m.box(0, 0.05, -0.32, 0.56, 0.62, 0.26, hex(0xb8bcc4), M.MALT, { bevel: 0.08 }); m.box(0.1, 0.08, 0.23, 0.22, 0.14, 0.04, C.rosa, M.MALT); for (const s of [-1, 1]) m.tube([[s * 0.16, -0.3, 0], [s * 0.22, -0.62, 0.06], [s * 0.2, -0.92, -0.04]], 0.14, W, M.MYK); m.tube([[-0.3, 0.2, 0], [-0.56, -0.05, 0.1], [-0.5, -0.3, 0.2]], 0.11, W, M.MYK); });
  mesh('romarm', (m) => { const W = hex(0xe9e6df); m.tube([[0, 0, 0], [0.3, 0.14, 0], [0.42, 0.5, 0.02]], 0.11, W, M.MYK); m.sphere(0.44, 0.58, 0.02, 0.13, C.rosa, M.MYK); });
  mesh('satellitt', (m) => { m.box(0, 0, 0, 0.8, 0.9, 0.8, hex(0xd8b45a), M.MESSING, { bevel: 0.06 }); for (const s of [-1, 1]) { m.box(s * 1.75, 0, 0, 2.1, 0.8, 0.05, hex(0x2a3f86), M.GLASS); for (let i = 0; i < 5; i++) m.box(s * (0.9 + i * 0.42), 0, 0.04, 0.03, 0.8, 0.02, C.krem, M.MALT); m.tube([[s * 0.4, 0, 0], [s * 0.75, 0, 0]], 0.04, C.stal, M.STAL); } m.tube([[0, 0.45, 0], [0, 0.95, 0.15]], 0.03, C.stal, M.STAL); m.sphere(0, 1.02, 0.18, 0.09, [1, 0.2, 0.1], M.LYS); });
  mesh('fly', (m) => { const W = hex(0xe6e2da); m.tube([[-2.2, 0, 0], [-1.2, 0, 0], [1.6, 0, 0], [2.3, -0.06, 0]], (k) => 0.34 * Math.min(1, 0.35 + k * 2.4, (1 - k) * 4 + 0.25), W, M.MALT, { sides: 16 }); m.prism([[-0.4, 0], [0.5, 0], [-0.7, -0.1]], -2.6, 2.6, hex(0xb8b6b0), M.MALT); m.prism([[-2.2, 0.1], [-1.6, 0.1], [-2.2, 1.0], [-2.5, 1.0]], -0.05, 0.05, C.rosa, M.MALT); for (let i = 0; i < 8; i++) m.sphere(-1.0 + i * 0.32, 0.08, 0.32, 0.055, hex(0xffd9a0), M.LYS, { a: 8, b: 6 }); });
  mesh('zzz', (m) => m.tube([[-0.45, 0.5, 0], [0.45, 0.5, 0], [-0.45, -0.5, 0], [0.45, -0.5, 0]], 0.1, [1, 1, 1], M.MYK, { sides: 7 }));
  // Breiflabben. Den sover med øynene igjen, og det er bare fjæra du ser
  mesh('angler', (m) => { const H = hex(0x5b4274), D = hex(0x3b2a52), L = hex(0x8b6a9e), rr = rng(5); m.sphere(0, 0, -0.95, 3.6, H, M.MYK, { sx: 1.08, sy: 0.96, sz: 0.36, a: 48, b: 32 }); m.sphere(0, 0.1, -3.6, 3.3, D, M.MYK, { a: 32, b: 22 }); m.sphere(0, 0.3, -7, 1.8, D, M.MYK, { a: 24, b: 16 });
    for (const s of [-1, 1]) { m.sphere(s * 1.75, 1.75, -0.35, 1.02, H, M.MYK, { a: 26, b: 18 }); for (let i = 0; i < 7; i++) { const a = 0.75 - i * 0.26; m.tube([[s * 3.3, -0.4, -1.4], [s * (3.3 + Math.cos(a) * 1.3), -0.4 + Math.sin(a) * 1.4, -1.5], [s * (3.3 + Math.cos(a) * 2.2), -0.6 + Math.sin(a) * 2.3, -1.8]], (k) => 0.26 - 0.2 * k, i % 2 ? L : D, M.MYK, { sides: 8 }); } }
    for (let i = 0; i < 46; i++) { const a = rr() * 6.283, d = 0.45 + rr() * 0.52, x = Math.cos(a) * d * 3.88, y = Math.sin(a) * d * 3.45; if (y < 1.0 && y > -2.4 && Math.abs(x) < 3.1) continue; const z = -0.95 + 1.3 * Math.sqrt(Math.max(0, 1 - d * d)); m.sphere(x, y, z, 0.08 + rr() * 0.2, rr() < 0.5 ? L : D, M.MYK, { a: 10, b: 8 }); }
    for (let i = 0; i < 5; i++) m.tube([[-0.8 + i * 0.4, 3.3, -1.2], [-1.1 + i * 0.55, 4.0 + (i % 2) * 0.3, -1.6]], (k) => 0.13 - 0.1 * k, L, M.MYK, { sides: 7 }); });
  mesh('lepp', (m) => m.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.cos(a), Math.sin(a), -0.35 * Math.cos(a) ** 2]; }), 0.11, hex(0x8b4a6e), M.MYK, { sides: 10 }));
  mesh('tann', (m) => m.tube([[0, 0.12, 0], [0.02, -0.5, 0.05], [0, -1, 0.12]], (k) => 0.13 * (1 - k * 0.93), hex(0xf2ead0), M.MALT, { sides: 9 }));
  mesh('lokkesnor', (m) => m.tube([[0, 0.3, 0], [0, 2.6, 0], [0.02, 4.8, -0.06], [0.25, 6.1, -0.3], [0.3, 5.7, -0.62], [0, 3.8, -1]], (k) => 0.014 + 0.11 * Math.max(0, k - 0.45), hex(0xcfc6b4), M.MYK, { sides: 7 }));
  mesh('mutter', (m) => { m.torus(0, 0, 0, 0.11, 0.05, C.stal, M.STAL, { n: 6, k: 6 }); });
  mesh('halv', (m) => { m.sphere(0, 0, 0, 1, [1, 1, 1], M.GELE, { a: 26, b: 18 }); for (let i = 0; i < m.v.length; i += 14) { m.v[i + 10] = m.v[i] * 0.4; m.v[i + 11] = m.v[i + 1] * 0.4; } });
  mesh('oye', (m) => { m.sphere(0, 0, 0, 1, [0.014, 0.016, 0.018], M.GUMMI, { a: 18, b: 12 }); m.sphere(-0.26, 0.4, 0.8, 0.29, [0.95, 0.93, 0.86], M.LYS, { a: 12, b: 8 }); m.sphere(0.34, -0.4, 0.82, 0.13, [0.5, 0.56, 0.42], M.LYS, { a: 8, b: 6 }); });
  mesh('munn', (m) => { m.sphere(0, 0, 0, 1, [0.03, 0.012, 0.014], M.GUMMI, { a: 18, b: 12 }); m.sphere(0, -0.5, 0.35, 0.6, [0.42, 0.09, 0.08], M.GUMMI, { a: 14, b: 10, sy: 0.6 }); });
  // Snella: et hjul med spor, stripet så du ser når det spinner
  mesh('snelle', (m) => { for (const z of [-0.16, 0.16]) m.torus(0, 0, z, 0.3, 0.05, C.krem, M.MALT, { n: 30, k: 8 }); m.cyl([0, 0, -0.16], [0, 0, 0.13], 0.23, C.kald, M.MALT, { sides: 28 }); for (let i = 0; i < 3; i++) m.box(0, 0, 0.14, 0.46, 0.07, 0.04, C.krem, M.MALT, { rot: i * 60, bevel: 0.01 }); m.sphere(0, 0, 0.17, 0.075, C.messing, M.MESSING); });
  mesh('halo', (m) => m.torus(0, 0, 0.1, 0.5, 0.022, [1, 1, 1], M.LYS, { n: 36, k: 6 }));
  mesh('drage', (m) => { for (const [x, y, r, c] of [[-0.5, 1.7, 0.42, hex(0xff6a4d)], [0.5, 1.75, 0.4, hex(0x4bb8b0)], [0, 2.25, 0.46, hex(0xffb03b)]]) { m.sphere(x, y, -0.3, r, c, M.GUMMI, { a: 24, b: 16, sy: 1.15 }); m.tube([[x, y - r * 1.12, -0.3], [x * 0.4, 0.75, -0.25], [0, 0.32, -0.2]], 0.014, C.krem, M.MYK, { sides: 5 }); } });
  for (const q of level.spools) if (!q.motion) {
    if (q.y < T0) { g.cyl([q.x, q.y, -3], [q.x, q.y, -0.2], 0.07, C.stal, M.STAL); g.box(q.x, q.y, -2.92, 0.7, 0.7, 0.12, C.kaldMork, M.MALT, { bevel: 0.03 }); }
    else { if (q.y > Y(106)) heng(q.x, q.y + 0.1, -1.5); else stolpe(q.x, q.y + 0.2, 0.34); g.cyl([q.x, q.y, -1.5], [q.x, q.y, -0.2], 0.07, C.stal, M.STAL); }
  }
  // Portene i lett modus: halvdelen fra x = 0 til 1, strukket ut fra veggen
  for (const s of level.shapes) if (s.gate !== undefined) mesh('port' + s.gate, (m) => {
    const rr = rng(40 + s.gate), W = 11.35;
    if (s.slag === 'planker') { for (let k = 0; k < 4; k++) { m.seed = rr(); m.box(W / 2, -0.12, -0.95 + k * 0.38, W, 0.2, 0.35, mix(C.tre, C.treMork, rr()), M.TRE, { bevel: 0.03 }); } for (let x = 1.1; x < W; x += 2.2) m.box(x, -0.13, 0.4, 0.16, 0.3, 0.05, C.rust, M.RUST, { bevel: 0.01 }); }
    else if (s.slag === 'nett') { for (const z of [-0.9, -0.3, 0.3]) m.tube([[0, -0.08, z], [W, -0.08, z]], 0.06, C.treMork, M.TRE); for (let x = 0.2; x < W; x += 0.42) { m.tube([[x, -0.06, 0.3], [x + 0.3, -0.42, 0.34], [x + 0.42, -0.06, 0.3]], 0.025, C.krem, M.MYK, { sides: 5 }); m.tube([[x, -0.05, -0.9], [x + 0.2, -0.05, 0.3]], 0.025, C.krem, M.MYK, { sides: 5 }); } }
    else for (let i = 0; i < 46; i++) m.sphere(rr() * W, -0.28 - rr() * 0.12, -0.9 + rr() * 1.1, 0.24 + rr() * 0.16, [1, 0.94, 0.88], M.MYK, { sy: 0.7, a: 14, b: 10 });
  });
  mesh('trykk', (m) => { m.torus(0, 0, 0, 1, 0.014, [1, 1, 1], M.LYS); for (let i = 0; i < m.v.length; i += 14) { const y = m.v[i + 1]; m.v[i + 1] = m.v[i + 2] * 1.2 + y * 0.3; m.v[i + 2] = -y; } });
  mesh('prikk', (m) => m.sphere(0, 0, 0, 1, [1, 1, 1], M.LYS, { a: 10, b: 7 }));

  // --- Knagger ----------------------------------------------------------------------
  mesh('ballong', (q) => { q.sphere(0, 1.05, -0.1, 0.62, [1, 1, 1], M.GUMMI, { a: 28, b: 18, sy: 1.18 }); q.tube([[0, 0.34, -0.1], [0.04, 0.2, -0.1], [0, 0.05, -0.05]], 0.012, C.krem, M.MYK); q.torus(0, 0, 0, 0.13, 0.035, C.messing, M.MESSING, { n: 20, k: 8 }); });
  mesh('ledning', (q) => { q.cyl([0, 0, -0.18], [0, 0, 0.12], 0.13, C.krem, M.MALT); q.torus(0, 0, 0.02, 0.14, 0.045, C.tegl, M.MALT, { n: 20, k: 8 }); });
  mesh('rusten', (q) => { q.cyl([0, 0, -2.9], [0, 0, 0.1], 0.055, C.rust, M.RUST); q.sphere(0, 0, 0.12, 0.13, C.rustLys, M.RUST); q.torus(0, 0, 0.02, 0.17, 0.03, C.rustLys, M.RUST, { n: 18, k: 6 }); });
  mesh('spiker', (q) => { q.cyl([0, 0, -2.9], [0, 0, 0.1], 0.06, C.messing, M.MESSING); q.sphere(0, 0, 0.12, 0.17, C.messing, M.MESSING); });
  level.pegs.forEach((p, i) => {
    if (p.kind === 'spiker' && !p.motion) {
      const deep = p.y > T0 ? -0.5 : -2.9;
      g.cyl([p.x, p.y, deep], [p.x, p.y, 0.1], 0.06, C.messing, M.MESSING); g.sphere(p.x, p.y, 0.12, 0.17, C.messing, M.MESSING); g.torus(p.x, p.y, -0.05, 0.15, 0.03, C.svart, M.STAL, { n: 18, k: 6 });
      if (p.look === 'antenne') { g.tube([[p.x, p.y - 6, -1.3], [p.x, p.y + 0.9, -1.3]], 0.05, C.stal, M.RUST); g.tube([[p.x, p.y, -1.3], [p.x, p.y, -0.2]], 0.045, C.stal, M.RUST); for (let k = 0; k < 4; k++) g.tube([[p.x - 0.75 + k * 0.1, p.y + 0.25 + k * 0.18, -1.3], [p.x + 0.75 - k * 0.1, p.y + 0.25 + k * 0.18, -1.3]], 0.02, C.stal, M.RUST); }
      if (p.look === 'kvist') g.tube([[p.x - 3.5, p.y - 0.8, -2.4], [p.x - 1.6, p.y - 0.3, -1.2], [p.x, p.y, -0.2], [p.x + 1.0, p.y + 0.5, 0]], (k) => 0.16 - 0.11 * k, C.treMork, M.TRE);
    }
    p.index = i;
  });

  // --- Tannhjul og pendel -------------------------------------------------------------
  level.gears.forEach((q, i) => { mesh('hjul' + i, (m) => { m.seed = R(); m.gear(q.r, q.teeth, q.th, q.tw, -0.85, F - 0.05, C.messing, M.MESSING); }); g.cyl([q.x, q.y, -3], [q.x, q.y, -0.8], 0.22, C.svart, M.STAL); });
  mesh('pendel', (m) => { m.tube([[0, 6.8, -0.5], [0, 0.5, -0.5]], 0.06, C.messing, M.MESSING); m.cyl([0, 0, -0.75], [0, 0, -0.4], 0.62, C.messing, M.MESSING, { sides: 40 }); m.torus(0, 0, -0.5, 0.62, 0.07, C.messing, M.MESSING, { n: 40 }); m.sphere(0, 0, 0.05, 0.18, C.messing, M.MESSING); m.cyl([0, 0, -0.4], [0, 0, 0], 0.07, C.svart, M.STAL); });
  mesh('magnet', (m) => { m.cyl([0, 0, -0.9], [0, 0, 0.2], 0.6, hex(0x3a3d42), M.MALT, { sides: 32 }); m.torus(0, 0, 0.2, 0.5, 0.1, C.rust, M.RUST); m.cyl([0, 0, 0.18], [0, 0, 0.26], 0.2, C.stal, M.STAL); });
  // Presshodet, medbringerne på båndet, løpekatten på kranen og hengelåsen på snarveiene
  mesh('stansehode', (m) => {
    m.box(0, 0.42, -0.4, 1.6, 0.84, 1.45, C.kald, M.MALT, { bevel: 0.07 }); m.box(0, 0.05, -0.4, 1.66, 0.1, 1.5, C.stal, M.STAL, { bevel: 0.02 });
    for (let i = 0; i < 5; i++) { const x = -0.74 + i * 0.32; m.prism([[x, 0.2], [x + 0.14, 0.2], [x + 0.28, 0.42], [x + 0.14, 0.42]], 0.32, 0.335, hex(0xf0b429), M.MALT, { bevel: 0.001 }); }
    m.cyl([0, 0.8, -0.4], [0, 3.2, -0.4], 0.3, C.stal, M.STAL, { sides: 24 }); for (const x of [-0.6, 0.6]) m.cyl([x, 0.8, -0.4], [x, 3.2, -0.4], 0.08, C.stal, M.STAL, { sides: 12 });
  });
  mesh('stanselys', (m) => m.sphere(0, 0, 0, 0.075, [1, 1, 1], M.LYS));
  mesh('medbringer', (m) => m.box(0, 0, -0.4, 0.09, 0.05, 1.44, C.stal, M.GUMMI, { bevel: 0.015 }));
  mesh('katt', (m) => { m.box(0, 0, -0.75, 1.1, 0.32, 0.5, hex(0xf0b429), M.MALT, { bevel: 0.05 }); for (const x of [-0.36, 0.36]) m.cyl([x, 0.1, -0.5], [x, 0.1, -0.42], 0.15, C.stal, M.STAL, { sides: 18 }); m.tube([[0, -0.1, -0.7], [0, -0.75, -0.5]], 0.07, C.stal, M.STAL); });
  mesh('hengelas', (m) => { m.box(0, -0.13, 0, 0.36, 0.3, 0.13, C.messing, M.MESSING, { bevel: 0.05 }); m.tube([[-0.11, 0, 0], [-0.11, 0.13, 0], [-0.06, 0.21, 0], [0.06, 0.21, 0], [0.11, 0.13, 0], [0.11, 0, 0]], 0.032, C.stal, M.STAL); m.cyl([0, -0.1, 0.06], [0, -0.1, 0.075], 0.038, C.svart, M.STAL, { sides: 12 }); m.box(0, -0.17, 0.07, 0.028, 0.1, 0.012, C.svart, M.STAL); });
  mesh('magnetring', (m) => { m.torus(0, 0, 0.27, 0.36, 0.045, [1, 1, 1], M.LYS, { n: 32, k: 8 }); });
  for (const m of level.magnets) if (!m.gun && !m.motion) g.tube([[m.x, m.y + 0.5, -0.9], [m.x, m.tak ?? 33.0, -0.9]], 0.05, C.stal, M.STAL);
  // Kranskinnen, bakveggen i pressa og rørene opp til lokket
  g.box(1.1, 32.62, -1.25, 17.6, 0.16, 0.3, C.kaldMork, M.MALT); g.box(1.1, 32.38, -1.25, 17.6, 0.08, 0.5, C.stal, M.STAL); for (const x of [-7.2, -1.6, 4.0, 9.4]) g.box(x, 32.8, -1.25, 0.3, 0.3, 0.6, C.kaldMork, M.MALT);
  g.box(0, 35.05, -2.95, 21.8, 3.1, 0.1, hex(0x1b3946), M.MALT); striper(-10.8, 10.8, 33.72, -2.88, 0.22); striper(-10.8, 10.8, 36.42, -2.88, 0.22); for (let x = -10; x < 11; x += 2.5) for (const y of [34.05, 36.1]) g.sphere(x, y, -2.88, 0.06, C.stal, M.STAL, { a: 8, b: 6 });
  for (const x of [4.2, 1.0, -2.2]) g.tube([[x + 0.6, 39.3, -0.6], [x + 0.6, 40.4, -0.9], [x + 1.6, 40.8, -1.6], [10.6, 40.8, -2.2]], 0.09, C.rust, M.RUST);
  const dunGeo = (m, ox, oy, S) => { const f = m.v.length; // fjæra: en krum fane med to hakk, tydelig pinne og litt dun ved roten
    const rr = rng(21), at = (k) => [k * 0.86, 0.26 * k * k], K = 34, J = 6, W = (k, sd) => (sd > 0 ? 0.17 : 0.125) * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * k) ** 0.85) ** 0.6 * (1 - 0.25 * k), hakk = (k, sd) => { let h = 1; for (const [a, q] of sd > 0 ? [[0.62, 0.45], [0.34, 0.25]] : [[0.5, 0.4]]) if (k > a && k < a + 0.09) h -= q * (1 - (k - a) / 0.09); return h; };
    m.tube([-0.1, 0.1, 0.35, 0.65, 0.97].map((k) => [...at(k).map((v, i) => (k < 0 ? [-0.1, 0.012][i] : v)), 0]), (k) => 0.021 - 0.015 * k, [0.93, 0.8, 0.56], M.MYK, { sides: 7 }); m.glow = 0.14;
    for (const side of [1, -1]) for (const sd of [1, -1]) { const id = []; for (let i = 0; i <= K; i++) { const k = 0.1 + 0.9 * (i / K); id.push(Array.from({ length: J + 1 }, (_, j) => { const v = j / J, kk = Math.min(1.04, k + v * v * 0.13 * (1 - k)), [x, y] = at(kk), t = Math.atan2(0.52 * kk, 0.86), w = W((k - 0.1) / 0.9, sd) * hakk(k, sd) * v * sd, z = side * (0.016 * (1 - v * v) + 0.002) + 0.05 * v * v, r = i % 2 ? 0.96 : 1, n = [-Math.sin(t) * sd * v * 0.45 + (i % 2 ? 0.12 : -0.12), Math.cos(t) * sd * v * 0.45, side], l = Math.hypot(...n); return m.vert([x - Math.sin(t) * w, y + Math.cos(t) * w, z], n.map((q) => q / l), [r, r * (0.985 - 0.02 * v), r * (0.95 - 0.05 * (1 - k))], M.MYK, v, k); })); } for (let i = 0; i < K; i++) for (let j = 0; j < J; j++) { m.tri(id[i][j], id[i + 1][j], id[i + 1][j + 1]); m.tri(id[i][j], id[i + 1][j + 1], id[i][j + 1]); } }
    for (let i = 0; i < 14; i++) { const k = 0.05 + rr() * 0.14, sd = i % 2 ? 1 : -1, [x, y] = at(k), l = 0.09 + rr() * 0.05, a = sd * (1.0 + rr() * 0.5), z = (rr() - 0.5) * 0.06; m.tube([0, 0.5, 1].map((t) => [x + Math.cos(a - sd * 0.7 * t) * l * t, y + Math.sin(a - sd * 0.7 * t) * l * t, z * t]), (t) => 0.02 * (1 - t * 0.7), [1, 0.98, 0.94], M.MYK, { sides: 5 }); }
    m.glow = 0; for (let i = f; i < m.v.length; i += 14) { m.v[i] = (m.v[i] + ox) * S; m.v[i + 1] = (m.v[i + 1] + oy) * S; m.v[i + 2] *= S; }
  };
  mesh('dunk', (m) => dunGeo(m, 0, 0, 1));
  // Klumpens egen paraply. Toppen av duken er i origo, stanga går fra labben (0) til toppen (1)
  mesh('stang', (m) => { m.tube([[0, -0.1, 0], [0, 1.06, 0]], 0.022, C.treMork, M.TRE, { sides: 7 }); m.tube([[0, -0.08, 0], [0.01, -0.17, 0], [0.06, -0.21, 0], [0.11, -0.17, 0]], 0.03, C.treMork, M.TRE, { sides: 7 }); });
  mesh('skjerm', (m) => {
    const Rb = 8, S = 6, K = 9, gul = hex(0xcf9430), lys = hex(0xe6d3a4), T = 1.35;
    for (let r = 0; r < Rb; r++) {
      const id = [], col = r % 2 ? lys : gul;
      for (let j = 0; j <= K; j++) { const u = j / K; id.push(Array.from({ length: S + 1 }, (_, i) => { const w = i / S, a = ((r + w) / Rb) * 6.2832, bul = 4 * w * (1 - w), rad = (Math.sin(u * T) / Math.sin(T)) * (1 - bul * 0.04 * u), y = (-0.5 * (1 - Math.cos(u * T))) / (1 - Math.cos(T)) + bul * 0.07 * u * u, n = [Math.cos(a) * u * 0.9, 1.05 - u * 0.55, Math.sin(a) * u * 0.9], l = Math.hypot(...n); return m.vert([Math.cos(a) * rad, y, Math.sin(a) * rad], n.map((v) => v / l), col, M.MYK, w, u); })); }
      for (let j = 0; j < K; j++) for (let i = 0; i < S; i++) { m.tri(id[j][i], id[j][i + 1], id[j + 1][i + 1]); m.tri(id[j][i], id[j + 1][i + 1], id[j + 1][i]); }
    }
    m.sphere(0, 0.03, 0, 0.045, C.treMork, M.TRE, { a: 8, b: 6 });
  });
  mesh('dun', (m) => dunGeo(m, -0.4, -0.08, 1.25));
  fuglMeshes(mesh, rng); nakenMeshes(mesh, rng);
  mesh('skydott', (m) => { const r = rng(5); for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * 1.5; m.sphere(x, (r() - 0.3) * 0.5 * (1.2 - Math.abs(x) * 0.6), (r() - 0.5) * 0.7, (0.3 + r() * 0.35) * (1.25 - Math.abs(x) * 0.5), [1, 0.93, 0.86], M.MYK, { sy: 0.75, a: 14, b: 10 }); } });
  mesh('merke', (m) => { m.prism([[0, -0.09], [0.5, 0], [0, 0.09]], -0.02, 0.02, [1, 1, 1], M.LYS, { bevel: 0.01 }); });

  // --- Røret på utsiden ---------------------------------------------------------------
  for (const p of level.pipes) {
    const pts = p.pts.map((q, i) => [q[0], q[1], i < 2 ? -0.2 : 0]); const sm = [];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) sm.push(a.map((v, q) => v + ((b[q] - v) * k) / n)); }
    sm.push(pts[pts.length - 1]);
    g.tube(sm, 0.42, C.kaldLys, M.MALT, { sides: 16, caps: false });
    for (let y = 4; y < T0; y += 5) g.torus(12.6, y, 0, 0.01, 0.01, C.kald, M.MALT, { n: 3, k: 3 });
    const [x0, y0, x1, y1] = p.mouth;
    g.prism([[x0 + 0.35, y0 - 0.1], [x1 - 0.3, y0 - 0.1], [x1 + 0.1, y1 + 0.1], [x0 - 0.1, y1 - 0.3]], -1.3, -0.5, C.kaldLys, M.MALT); // trakt
    g.tube([[x0 - 0.2, y1 - 0.25, 0.3], [x1 + 0.15, y1 + 0.1, 0.3]], 0.07, C.kald, M.MALT);
  }

  // Alt under er tegnet i de gamle høydene, og løftes etterpå
  gammelt();
  // --- Tårnet -------------------------------------------------------------------------
  const W = 11.8;
  const wall = (y0, y1, z, col, m = M.MUR) => g.quad([-W, y0, z], [W, y0, z], [W, y1, z], [-W, y1, z], col, m, [[-W, y0], [W, y0], [W, y1], [-W, y1]]);
  g.seed = 0.31; wall(0, 20, -3, hex(0x7a4a3c)); g.seed = 0.52; wall(20, 42, -3, hex(0x5d4a40)); g.seed = 0.77; wall(42, 66, -3, hex(0x32474a));
  for (const s of [-1, 1]) {
    g.box(s * 11.4, 43, -1.4, 0.8, 46, 3.6, C.kveldstegl, M.MUR, { bevel: 0.03 });
    g.box(s * 11.4, 43, 0.42, 0.62, 46, 0.1, C.kald, M.MALT);
    g.box(s * 11.75, 10, -4.4, 0.7, 20, 3.4, C.tegl, M.MUR);
    g.quad([s * W, 0, -3], [s * W, 0, -14], [s * W, 66, -14], [s * W, 66, -3], C.tegl, M.MUR, [[0, 0], [11, 0], [11, 66], [0, 66]], [s, 0, 0]);
  }
  for (const y of [20.1, 41.5, 65.9]) g.box(0, y, -2.7, 24.4, 0.5, 0.7, C.stein, M.MUR);
  const window = (x, y, w, h, col, glow) => {
    g.glow = glow; g.box(x, y, -2.98, w, h, 0.05, col, M.GLASS); g.glow = 0;
    const f = C.treMork; g.box(x, y - h / 2 - 0.08, -2.85, w + 0.5, 0.16, 0.4, C.stein, M.MUR); g.box(x, y + h / 2 + 0.07, -2.9, w + 0.3, 0.14, 0.25, f, M.TRE);
    for (const q of [-w / 2, 0, w / 2]) g.box(x + q, y, -2.92, 0.09, h, 0.14, f, M.TRE); for (const q of [-h / 6, h / 6]) g.box(x, y + q, -2.92, w, 0.07, 0.12, f, M.TRE);
  };
  const warm = hex(0xffb35c), moon = hex(0x5fa3c9);
  for (const [x, y] of [[-9.6, 11.6], [3.6, 14.2], [8.8, 10.8], [-2.3, 14.0]]) window(x, y, 1.5, 2.1, warm, 1.5);
  window(8.9, 5.0, 1.3, 1.9, hex(0x182630), 0.05);
  for (const [x, y] of [[-8.9, 30.4], [8.8, 25.6], [-8.9, 39.4]]) window(x, y, 1.7, 2.7, moon, 0.55);
  // Verktøyveggen
  { const rr = rng(21); g.box(-2.0, 24.0, -2.9, 7.5, 3.4, 0.1, C.treMork, M.TRE);
    for (let i = 0; i < 30; i++) { const up = i < 18; if (up) { continue; } const x = up ? 0.4 + rr() * 8 : -5.2 + rr() * 6.4, y = up ? 32.8 + rr() * 4 : 23.2 + rr() * 1.8, k = rr(), a = (rr() - 0.5) * 24, l = 0.5 + rr() * 0.6;
      if (k < 0.4) { g.box(x, y, -2.75, 0.09, l, 0.09, C.tre, M.TRE, { rot: a }); g.box(x + Math.sin((-a * Math.PI) / 180) * l * 0.5, y + l * 0.5, -2.72, 0.38, 0.16, 0.16, C.stal, M.RUST, { rot: a }); }
      else if (k < 0.7) { g.torus(x, y, -2.75, 0.17, 0.04, C.stal, M.STAL, { n: 18, k: 6 }); g.box(x, y - l * 0.5, -2.75, 0.1, l * 0.8, 0.06, C.stal, M.STAL); }
      else { g.prism([[x - 0.4, y], [x + 0.4, y - 0.06], [x + 0.4, y + 0.02], [x - 0.4, y + 0.22]], -2.8, -2.76, C.stal, M.STAL); } } }
  for (const x of [-10.2, 10.2]) for (let y = 22; y < 41; y += 0.01 + 6.3) g.box(x, y + 2.8, -2.6, 0.5, 6.2, 0.6, C.rust, M.RUST);
  // Kulissehjul og urskiven bak klokkeverket
  const back = [[-7.5, 46.5, 2.4, 16, 0.25], [8.2, 53.4, 2.2, 14, -0.3], [-1.4, 57.6, 3.2, 20, 0.12], [-9.3, 60.5, 1.7, 12, -0.4], [8.6, 47.2, 1.5, 10, 0.4]];
  back.forEach(([x, y, r, n, sp], i) => { mesh('bak' + i, (m) => m.gear(r, n, 0.28, ((Math.PI * 2 * r) / n) * 0.45, -0.18, 0.12, mix(C.messing, hex(0x1b2a2c), 0.55), M.MESSING, { spokes: 6 })); dyn.push({ kind: 'bakhjul', mesh: 'bak' + i, x, y, z: -2.5 - (i % 2) * 0.1, sp }); });
  g.glow = -0.62; g.cyl([-1.4, 57.6, -3.0], [-1.4, 57.6, -2.93], 4.6, hex(0xffdf9e), M.LYS, { sides: 64 }); g.glow = 0;
  g.torus(-1.4, 57.6, -2.9, 4.6, 0.2, C.messing, M.MESSING, { n: 64 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.box(-1.4 + Math.sin(a) * 4.0, 57.6 + Math.cos(a) * 4.0, -2.88, 0.16, i % 3 ? 0.4 : 0.75, 0.06, C.svart, M.MALT, { rot: (-a * 180) / Math.PI }); }
  mesh('viserm', (m) => m.prism([[-0.1, -0.6], [0.1, -0.6], [0.05, 3.6], [-0.05, 3.6]], 0, 0.06, C.svart, M.MALT)); mesh('viserh', (m) => m.prism([[-0.14, -0.5], [0.14, -0.5], [0.08, 2.4], [-0.08, 2.4]], 0, 0.06, C.svart, M.MALT));
  dyn.push({ kind: 'viser', mesh: 'viserm', x: -1.4, y: 57.6, z: -2.74, min: true }, { kind: 'viser', mesh: 'viserh', x: -1.4, y: 57.6, z: -2.8 });
  // Tårntoppen
  g.box(-7.4, 66.0, -7.5, 9, 0.6, 9, C.kaldMork, M.MALT); g.prism([[-12, 66], [12, 66], [9.5, 70.5], [-9.5, 70.5]], -14, -7, hex(0x25495c), M.SKIFER); g.prism([[-9.5, 70.5], [9.5, 70.5], [0, 80]], -13, -8, hex(0x25495c), M.SKIFER);

  loft(); for (const d of dyn) d.y = Y(d.y);
  // --- Skrap og landskap ----------------------------------------------------------------
  { const rr = rng(99);
    for (let i = 0; i < 520; i++) {
      const z = -4.5 - rr() * 30, side = rr() < 0.5 ? -1 : 1; let x = side * (12.6 + rr() * 34); if (i < 40) x = -10 + rr() * 21; const zz = i < 40 ? -1.6 - rr() * 1.2 : z;
      const hill = i < 40 ? 0.1 : (2.2 + 4.2 * Math.max(0, Math.sin(x * 0.21 + z * 0.17))) * rr(); const s = i < 40 ? 0.18 + rr() * 0.4 : 0.5 + rr() * 1.7;
      const col = mix([C.rust, C.kaldMork, C.treMork, C.stal, C.svart, C.rosaMork][Math.floor(rr() * 6)], C.svart, 0.35); g.seed = rr();
      const k = rr(), y = hill + s * 0.3;
      if (k < 0.55) g.box(x, y, zz, s * (0.6 + rr()), s * (0.4 + rr() * 0.8), s, col, rr() < 0.6 ? M.RUST : M.MALT, { rot: (rr() - 0.5) * 70 });
      else if (k < 0.78) g.torus(x, y, zz, s * 0.42, s * 0.17, C.svart, M.GUMMI, { n: 18, k: 7 });
      else { const a = rr() * 3.14; g.cyl([x, y, zz], [x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s, zz + 0.4], s * 0.13, col, M.RUST, { sides: 8 }); } }
    for (const [x, z, h] of [[-21, -19, 17], [27, -26, 22], [-38, -36, 26]]) { // kraner
      g.box(x, h / 2, z, 0.7, h, 0.7, C.rust, M.KULISSE); const d = x < 0 ? 1 : -1; g.box(x + d * 5, h, z, 15, 0.6, 0.6, C.rust, M.KULISSE); g.tube([[x, h + 3, z], [x + d * 11, h + 0.3, z]], 0.07, C.rust, M.KULISSE); g.tube([[x + d * 10, h, z], [x + d * 10, h - 7, z]], 0.05, C.svart, M.KULISSE); }
    for (let i = 0; i < 150; i++) { // byen
      const x = (rr() - 0.5) * 190, z = -46 - rr() * 46, w = 3 + rr() * 6, h = 5 + rr() * rr() * 24; const col = mix(hex(0x1c2a36), hex(0x2c3440), rr());
      g.box(x, h / 2, z, w, h, w, col, M.KULISSE); g.prism([[x - w * 0.55, h], [x + w * 0.55, h], [x, h + w * 0.5]], z - w / 2, z + w / 2, mix(col, C.tegl, 0.25), M.KULISSE);
      g.glow = 1.4; for (let k = 0; k < h * 0.5; k++) if (rr() < 0.42) g.box(x + (Math.floor(rr() * 4) - 1.5) * w * 0.2, 1.5 + Math.floor(rr() * h * 0.6) * 1.25, z + w / 2, 0.34, 0.5, 0.05, warm, M.LYS); g.glow = 0; }
    for (let L = 0; L < 3; L++) { // fjellrygger
      const z = -115 - L * 45, top = (x) => 14 + L * 13 + (6 + L * 3) * Math.sin(x * 0.031 + L * 2) + (4 + L * 2) * Math.sin(x * 0.083 + L * 5) + 2.2 * Math.abs(Math.sin(x * 0.23 + L)) + 1.1 * Math.sin(x * 0.61);
      for (let x = -190; x < 190; x += 2.5) g.quad([x, -2, z], [x + 2.5, -2, z], [x + 2.5, top(x + 2.5), z], [x, top(x), z], hex(0x25323f), M.KULISSE); }
  }
  // Fjerne master i ledningsonen
  gammelt();
  { const rr = rng(4); for (const [x, y, z] of [[-13, 74, -7], [13, 76, -9], [-18, 78, -20], [19, 78, -24]]) { g.box(x, (y + 31) / 2, z, 0.5, y + 31, 0.5, C.treMork, M.TRE); for (const q of [26, 29]) g.box(x, y + q, z, 5, 0.3, 0.3, C.treMork, M.TRE); }
    const wire = (a, b, sag, r = 0.022) => g.tube(Array.from({ length: 18 }, (_, i) => { const k = i / 17; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]; }), r, C.svart, M.KULISSE, { sides: 5, caps: false });
    for (const o of [-2.2, 2.2]) for (const q of [26, 29]) { wire([-13 + o, 74 + q, -7], [13 + o, 76 + q, -9], 1.6 + rr()); wire([-18 + o, 78 + q, -20], [-13 + o, 74 + q, -7], 0.8); wire([19 + o, 78 + q, -24], [13 + o, 76 + q, -9], 0.8); } }

  loft();
  // --- Skilt og høydemerker -------------------------------------------------------------
  for (let y = 10; y < T0; y += 10) label(`${y} m`, y > 21 && y < Y(42) ? -9.1 : -10.1, y + 0.4, -2.55, 0.62, C.krem);
  for (const [s, x, y, z, h, o] of level.texts || []) label(s, x, y, z, h, o?.col || C.krem, o);

  // Neonskiltet: bokstavene er bøyd av én tråd. O-en ser på deg
  const arc = (cx, cy, r, a0, a1, n = 14, ky = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * ky]; });
  const NB = (x) => [[[x, 0], [x, 2.0], [x + 0.6, 2.0], ...arc(x + 0.65, 1.52, 0.48, 90, -90), [x, 1.04]], [[x + 0.6, 1.04], ...arc(x + 0.7, 0.52, 0.52, 90, -90), [x, 0]]];
  const ror = (m, L, r = 0.075, s = 10) => { for (const l of L) m.tube(l.map((p) => [p[0], p[1], 0]), r, [1, 1, 1], M.LYS, { sides: s }); };
  mesh('neon', (m) => { ror(m, [...NB(0.1), [[2.0, 2.0], [2.0, 0], [3.0, 0]], arc(4.45, 0.96, 0.92, 0, 360, 34, 1.06), arc(4.45, 0.72, 0.26, 200, 340, 8), ...NB(6.0)]); for (const x of [4.14, 4.76]) m.sphere(x, 1.14, 0, 0.12, [1, 1, 1], M.LYS, { a: 12, b: 8, sy: 1.4 }); });
  // Slik blir skiltet når du kommer hjem med alle sammen
  mesh('neonfugl', (m) => ror(m, [...NB(0.0), [[1.75, 0], [1.75, 2.0]], [[2.35, 0], [2.35, 2.0], [2.95, 2.0], ...arc(3.0, 1.5, 0.5, 90, -90), [2.35, 1.0]], [[2.95, 1.0], [3.5, 0]], [[4.0, 0], [4.0, 2.0], [4.3, 2.0], ...arc(4.35, 1.0, 1.0, 90, -90, 18), [4.0, 0]], [...arc(6.45, 1.5, 0.5, 40, 270, 14), ...arc(6.45, 0.5, 0.5, 90, -140, 14)]]));
  const BOK = { O: [arc(0.5, 0.5, 0.46, 0, 360, 18)], F: [[[0.1, 0], [0.1, 1], [0.8, 1]], [[0.1, 0.52], [0.65, 0.52]]], A: [[[0, 0], [0.45, 1], [0.9, 0]], [[0.18, 0.36], [0.72, 0.36]]], E: [[[0.8, 1], [0.1, 1], [0.1, 0], [0.8, 0]], [[0.1, 0.52], [0.68, 0.52]]], T: [[[0, 1], [0.9, 1]], [[0.45, 1], [0.45, 0]]], H: [[[0.1, 0], [0.1, 1]], [[0.8, 0], [0.8, 1]], [[0.1, 0.52], [0.8, 0.52]]], R: [[[0.1, 0], [0.1, 1], [0.5, 1], ...arc(0.52, 0.75, 0.25, 90, -90, 8), [0.1, 0.5]], [[0.5, 0.5], [0.82, 0]]], N: [[[0.1, 0], [0.1, 1], [0.8, 0], [0.8, 1]]], S: [[...arc(0.45, 0.75, 0.25, 40, 270, 8), ...arc(0.45, 0.25, 0.25, 90, -140, 8)]], M: [[[0, 0], [0.1, 1], [0.45, 0.4], [0.8, 1], [0.9, 0]]] };
  for (const [navn, t] of [['neonu', 'OF A FEATHER'], ['neonen', 'OF ONE FEATHER'], ['neonnoen', 'OF SOME FEATHERS']]) mesh(navn, (m) => { const w = Math.min(0.555, 6.66 / t.length); [...t].forEach((c, i) => ror(m, (BOK[c] || []).map((L) => L.map((p) => [0.32 + i * w + p[0] * w * 0.757, -0.92 + p[1] * 0.46])), 0.035, 7)); });
  // Knutene i nettet: åpningen mellom to er så bred som halve deg
  mesh('knute', (m) => { m.sphere(0, 0, 0, 0.16, [1, 1, 1], M.MYK, { sy: 1.5, a: 16, b: 12 }); for (const y of [-0.13, 0, 0.13]) m.torus(0, y, 0, 0.145 - Math.abs(y) * 0.28, 0.034, [0.9, 0.86, 0.78], M.MYK, { n: 16, k: 6 }); });
  for (const x of [-10.3, -8.1, -6.9, -4.3]) for (const y of [5.6, 6.6]) g.cyl([x, y, -3], [x, y, -2.75], 0.05, C.svart, M.STAL);

  // Lampene
  for (const l of level.lamps) { if (l.bare) continue; const top = l.y + 0.12; g.glow = 5; g.sphere(l.x, l.y, -1.9, 0.17, l.c.map((v) => Math.min(1, v)), M.LYS, { a: 14, b: 10 }); g.glow = 0; g.tube([[l.x, top + 0.02, -1.9], [l.x, top + 0.22, -1.9]], (k) => 0.4 - 0.32 * k, C.svart, M.MALT, { sides: 18, caps: false }); g.tube([[l.x, top + 0.2, -1.9], [l.x, top + 0.8, -2.1], [l.x, top + 0.9, -3]], 0.035, C.svart, M.MALT); }

  return { stat: g, text: t, meshes, dyn };
}

export function featherGeo(m, s, col) {
  const n = 14;
  m.tube(Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [(k - 0.5) * s, Math.sin(k * 2.4) * 0.12 * s, 0]; }), (k) => 0.018 * s * (1.1 - k), C.treLys, M.MYK, { sides: 5 });
  for (const sg of [-1, 1]) for (let i = 2; i < n; i++) {
    const k = i / n, x = (k - 0.5) * s, y = Math.sin(k * 2.4) * 0.12 * s, l = Math.sin(Math.min(1, k * 1.12) * Math.PI) * 0.2 * s + 0.03 * s, d = 0.085 * s;
    m.quad([x, y, 0], [x + d, y + 0.01, 0], [x + d * 1.7, y + sg * l, 0.03 * s], [x + d * 0.6, y + sg * l * 1.05, 0.03 * s], mix(col, [1, 1, 1], 0.3 * (i % 2)), M.MYK, undefined, [0, 0.2 * sg, 1]);
  }
}
