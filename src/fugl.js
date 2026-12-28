// Fuglene: svaler i flokken, og ungen som mister fjærene. Kropp, hode, hale og leddede vinger tegnes hver for seg.
// Nebbet peker langs +x, vingene ligger i xz-planet og slår rundt x-aksen.
import { M, mix, hex, mat } from './geo.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot, TAU = Math.PI * 2;
export const PENNER = 11; // fjær på hver av ungens vinger

// Glatt form av tverrsnitt [x, y, halv høyde, halv bredde]. Fargen velges av hvor på kroppen punktet sitter (opp = 1 på ryggen)
function loft(m, st, farge, n = 22) {
  const P = st.map(([x, y, a, b]) => Array.from({ length: n + 1 }, (_, i) => { const w = (i / n) * TAU; return [x, y + Math.cos(w) * a, Math.sin(w) * b]; })), id = [];
  for (let j = 0; j < st.length; j++) id.push(P[j].map((p, i) => {
    const w = (i / n) * TAU, q = st[Math.min(st.length - 1, j + 1)], r = st[Math.max(0, j - 1)], dx = q[0] - r[0] || 1e-4, sl = clamp((q[2] - r[2]) / dx, -4, 4), v = [-sl, Math.cos(w), Math.sin(w) * (st[j][2] / st[j][3])], l = hyp(...v);
    return m.vert(p, v.map((k) => k / l), farge(st[j][0], Math.cos(w)), M.MYK, p[0], p[1]);
  }));
  for (let j = 0; j < st.length - 1; j++) for (let i = 0; i < n; i++) { m.tri(id[j][i], id[j + 1][i + 1], id[j + 1][i]); m.tri(id[j][i], id[j][i + 1], id[j + 1][i + 1]); }
}
// Én fjær som et tynt, svakt hvelvet blad. o er rota, d retningen, s sideveis, u normalen
function blad(m, o, d, s, u, len, w, col, tip = col, kr = 0) {
  const n = 9, id = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, b = w * Math.min(1, 0.35 + k * 3) * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.55) / 0.45) ** 2)) + 0.002, c = mix(col, tip, k * k);
    id.push([-1, 0, 1].map((e) => { const h = (e ? 0 : 0.008) + kr * k * k, p = [0, 1, 2].map((q) => o[q] + d[q] * len * k + s[q] * b * e + u[q] * h), v = [0, 1, 2].map((q) => u[q] + s[q] * e * 0.35), l = hyp(...v); return m.vert(p, v.map((q) => q / l), e ? c : mix(c, [0, 0, 0], 0.12), M.MYK, p[0], p[2]); }));
  }
  for (let i = 0; i < n; i++) for (let e = 0; e < 2; e++) { m.tri(id[i][e], id[i][e + 1], id[i + 1][e + 1]); m.tri(id[i][e], id[i + 1][e + 1], id[i + 1][e]); }
}

// Hvor pennene sitter: de ytterste sju på hånda, resten på armen
const penn = (i, u) => {
  if (i < 7) { const k = i / 6, a = 0.18 + 1.12 * k; return { hand: true, o: [-0.02 - 0.03 * k, 0, 0.17 * (1 - k)], d: [-Math.sin(a), 0, Math.cos(a)], len: u ? 0.27 - 0.06 * k : 0.46 - 0.25 * k ** 0.8, w: u ? 0.042 : 0.036 }; }
  const k = (i - 7) / 3, a = 1.42 + 0.2 * k; return { hand: false, o: [-0.02, 0, 0.21 - 0.18 * k], d: [-Math.sin(a), 0, Math.cos(a)], len: u ? 0.19 : 0.2, w: 0.045 };
};

export function fuglMeshes(mesh, rng) {
  for (const u of [false, true]) {
    const pre = u ? 'unge' : 'svale', rygg = u ? hex(0x6f9fdc) : hex(0x27457d), mork = u ? hex(0x4d7cc0) : hex(0x182a52), buk = u ? hex(0xfff4e2) : hex(0xf3e6cf), rust = u ? hex(0xf59a62) : hex(0xb5522a), vinge = u ? hex(0xf4ecdf) : hex(0x20386a), tupp = u ? hex(0xffffff) : hex(0x141f3d);
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], glid = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const dun = (m, n, f, l) => { const r = rng(9); for (let i = 0; i < n; i++) { const [p, v, c] = f(r), a = r() * 0.05; m.tube([p, [p[0] + v[0] * l * 0.6 - a * 0.4, p[1] + v[1] * l * 0.6, p[2] + v[2] * l * 0.6], [p[0] + v[0] * l - a - 0.02, p[1] + v[1] * l - 0.008, p[2] + v[2] * l]], (k) => 0.0085 * (1 - k * 0.8), c, M.MYK, { sides: 4, caps: false }); } };
    const kf = (x, o) => mix(mix(buk, rygg, glid(-0.12, 0.25, o)), rust, u ? 0.9 * glid(0.05, 0.16, x) * (1 - glid(-0.2, 0.15, o)) : glid(0.13, 0.2, x) * (1 - glid(-0.1, 0.2, o)));
    mesh(pre + 'kropp', (m) => {
      const t = u ? 1.16 : 1; loft(m, [[-0.31, 0.035, 0.002, 0.002], [-0.29, 0.034, 0.022, 0.026], [-0.23, 0.025, 0.05, 0.055], [-0.15, 0.008, 0.086, 0.088], [-0.06, -0.004, 0.112, 0.11], [0.03, -0.006, 0.12, 0.117], [0.11, 0.004, 0.112, 0.108], [0.18, 0.026, 0.09, 0.088], [0.23, 0.05, 0.062, 0.062], [0.27, 0.065, 0.02, 0.02], [0.275, 0.066, 0.002, 0.002]].map(([x, y, a, b]) => [x * (u ? 0.86 : 1), y, a * t, b * t]), kf, 26);
      if (u) dun(m, 620, (r) => { const x = -0.2 + r() * 0.4, w = r() * TAU, R = 0.125 * Math.sqrt(Math.max(0.1, 1 - (x / 0.27) ** 2)), v = [-1.5, Math.cos(w) * 0.7, Math.sin(w) * 0.7]; return [[x, Math.cos(w) * R, Math.sin(w) * R], v, mix(kf(x, Math.cos(w)), [1, 1, 1], r() * 0.22)]; }, 0.046);
    });
    mesh(pre + 'hode', (m) => {
      const R = u ? 0.108 : 0.088, hf = (x, o) => u ? mix(mix(buk, rust, 0.75 * glid(-0.1, 0.05, x) * (1 - glid(-0.2, 0.1, o))), rygg, glid(0.05, 0.4, o)) : mix(mix(rust, rygg, glid(-0.12, 0.12, o - x * 2.2)), rust, glid(0.055, 0.075, x)), st = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, s = Math.max(0.002, Math.sin(a) * R); st.push([-Math.cos(a) * R * 1.08, 0, s, s * 0.95]); }
      loft(m, st, hf, 24); m.tube([[R * 0.86, -0.012, 0], [R + 0.03, -0.018, 0], [R + 0.062, -0.03, 0]], (k) => (u ? 0.03 : 0.026) * (1 - k * 0.94), u ? hex(0xf0b04a) : hex(0x23262c), M.MALT, { sides: 10 });
      for (const sd of [-1, 1]) { m.sphere(R * 0.5, R * 0.18, sd * R * 0.8, u ? 0.025 : 0.017, [0.012, 0.013, 0.016], M.GUMMI, { a: 14, b: 10 }); m.glow = 0.9; m.sphere(R * 0.62, R * 0.32, sd * (R * 0.8 + (u ? 0.018 : 0.011)), u ? 0.0075 : 0.005, [1, 1, 1], M.MYK, { a: 8, b: 6 }); m.glow = 0; }
      if (u) dun(m, 260, (r) => { const a = 1.1 + r() * 2.0, w = (r() - 0.5) * 2.4, v = [Math.cos(a), Math.sin(a) * Math.cos(w), Math.sin(a) * Math.sin(w)]; return [v.map((q) => q * R * 0.95), v, mix(rygg, [1, 1, 1], r() * 0.3)]; }, 0.044);
    });
    mesh(pre + 'hale', (m) => { const L = u ? 0.13 : 0.2; for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { const k = i / 3, a = sd * (0.05 + 0.24 * k); blad(m, [0.03, 0.004 * (3 - i), sd * 0.012 * i], [-Math.cos(a), -0.05, Math.sin(a)], Z, Y, L * (u ? 1 : 0.85 + 1.0 * k ** 3), u ? 0.022 : 0.024 - 0.008 * k, vinge, tupp); } });
    const arm = (m) => { m.tube([[0.035, 0.004, -0.03], [0.05, 0.012, 0.08], [0.045, 0.008, 0.2], [0.02, 0, 0.27]], (k) => 0.026 - 0.012 * k, rygg, M.MYK, { sides: 10 }); for (let i = 0; i < 7; i++) { const z = 0.0 + i * 0.038; blad(m, [0.045, 0.014, z], [-0.98, 0, 0.18], Z, Y, 0.12, 0.034, rygg, mork); } };
    const hand = (m) => { m.tube([[0.02, 0, -0.01], [0.01, 0, 0.1], [-0.02, 0, 0.19]], (k) => 0.016 - 0.01 * k, rygg, M.MYK, { sides: 8 }); for (let i = 0; i < 5; i++) { const a = 0.3 + i * 0.22; blad(m, [0.005, 0.01, 0.13 - i * 0.03], [-Math.sin(a), 0, Math.cos(a)], [Math.cos(a), 0, Math.sin(a)], Y, 0.12, 0.028, rygg, mork); } };
    const sett = (m, i) => { const p = penn(i, u); blad(m, p.o, p.d, [p.d[2], 0, -p.d[0]], Y, p.len, p.w, vinge, tupp, 0.03); };
    mesh(pre + 'arm', (m) => { arm(m); if (!u) for (let i = 7; i < PENNER; i++) sett(m, i); });
    mesh(pre + 'hand', (m) => { hand(m); if (!u) for (let i = 0; i < 7; i++) sett(m, i); });
    if (u) for (let i = 0; i < PENNER; i++) mesh('ungepenn' + i, (m) => sett(m, i));
    // Vingen lagt inntil kroppen
    mesh(pre + 'brett', (m) => { const L = u ? 0.2 : 0.4; for (let i = 0; i < 5; i++) blad(m, [0.06 - i * 0.03, 0.035 - i * 0.012, 0.112 - i * 0.003], [-0.985, -0.1 + i * 0.035, -0.12], Y, Z, L - i * 0.045, 0.042, vinge, tupp); loftSkulder(m, rygg, mork); });
    mesh(pre + 'bein', (m) => { for (const sd of [-1, 1]) { m.tube([[-0.02, 0.1, sd * 0.045], [0.0, 0.04, sd * 0.05], [-0.01, 0.0, sd * 0.05]], 0.008, hex(0x6b4a3a), M.MYK, { sides: 5 }); for (const a of [-0.5, 0, 0.5]) m.tube([[-0.01, 0.004, sd * 0.05], [0.04, 0.004, sd * 0.05 + a * 0.05]], 0.006, hex(0x6b4a3a), M.MYK, { sides: 4 }); } });
  }
}
// Ungen uten fjær: rosa, nuppete og litt for liten til hodet sitt. 'flekk' er mellomtingen, med dun i flekker
const HUD = hex(0xf0917f), HUDM = hex(0xcf6660);
export function nakenMeshes(mesh, rng) {
  const st = [[-0.27, 0.05, 0.002, 0.002], [-0.25, 0.048, 0.03, 0.03], [-0.19, 0.026, 0.062, 0.058], [-0.1, 0.0, 0.094, 0.086], [-0.02, -0.012, 0.106, 0.095], [0.06, 0.0, 0.088, 0.08], [0.12, 0.028, 0.06, 0.056], [0.17, 0.06, 0.043, 0.042], [0.22, 0.09, 0.038, 0.038], [0.235, 0.098, 0.002, 0.002]], hud = (x, o) => mix(mix(HUD, [1, 0.86, 0.76], 0.35 * Math.max(0, -o)), HUDM, 0.5 * Math.max(0, o));
  const paa = (x, w) => { let i = 0; while (i < st.length - 2 && st[i + 1][0] < x) i++; const a = st[i], b = st[i + 1], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1), q = [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k); return [x, q[0] + Math.cos(w) * q[1], Math.sin(w) * q[2]]; };
  const kropp = (m, dott) => {
    loft(m, st, hud, 26); const r = rng(31); for (let i = 0; i < 150; i++) { const x = -0.22 + r() * 0.4, w = r() * TAU; m.sphere(...paa(x, w), 0.0055 + r() * 0.003, mix(HUD, [1, 0.9, 0.84], 0.45), M.MYK, { a: 6, b: 5 }); }
    for (let i = 0; i < dott; i++) { const f = Math.floor(r() * (dott > 20 ? 7 : 5)), x = [-0.16, 0.05, -0.04, 0.12, -0.1, 0.0, -0.2][f] + (r() - 0.5) * 0.07, w = [0.4, 1.9, 4.2, 5.6, 2.9, 0.1, 5.0][f] + (r() - 0.5) * 0.8, p = paa(x, w), v = [-0.6 - r(), Math.cos(w), Math.sin(w)], l = 0.05 + r() * 0.025; m.tube([p, p.map((q, n) => q + v[n] * l * 0.5), p.map((q, n) => q + v[n] * l * 0.8 - (n === 1 ? 0.01 : 0))], (k) => 0.008 * (1 - k * 0.8), mix(hex(0x6f9fdc), [1, 1, 1], r() * 0.6), M.MYK, { sides: 4, caps: false }); }
  };
  mesh('nakenkropp', (m) => kropp(m, 11)); mesh('flekkkropp', (m) => kropp(m, 190));
  mesh('nakenhode', (m) => {
    const Q = 0.1, p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, s = Math.max(0.002, Math.sin(a) * Q); p.push([-Math.cos(a) * Q * 1.06, 0, s, s * 0.95]); } loft(m, p, hud, 24); m.tube([[Q * 0.86, -0.012, 0], [Q + 0.03, -0.018, 0], [Q + 0.062, -0.03, 0]], (k) => 0.03 * (1 - k * 0.94), hex(0xf0b04a), M.MALT, { sides: 10 });
    for (const sd of [-1, 1]) { m.sphere(Q * 0.5, Q * 0.18, sd * Q * 0.8, 0.028, [0.012, 0.013, 0.016], M.GUMMI, { a: 14, b: 10 }); m.glow = 0.9; m.sphere(Q * 0.62, Q * 0.36, sd * (Q * 0.8 + 0.02), 0.0085, [1, 1, 1], M.MYK, { a: 8, b: 6 }); m.glow = 0; m.tube([[Q * 0.78, Q * 0.62, sd * Q * 0.62], [Q * 0.5, Q * 0.66, sd * Q * 0.76], [Q * 0.2, Q * 0.5, sd * Q * 0.86]], 0.007, HUDM, M.MYK, { sides: 5 }); } // brynene er det eneste den har igjen å uttrykke seg med
    for (const [a, l, z] of [[0.25, 0.11, -0.01], [-0.1, 0.14, 0.0], [-0.5, 0.1, 0.014]]) m.tube([0, 0.3, 0.6, 0.85, 1].map((k) => [-0.01 + Math.sin(a) * l * k - 0.05 * k * k, Q * 0.96 + Math.cos(a) * l * k - 0.035 * k ** 3, z * (1 + 3 * k)]), (k) => 0.0045 * (1 - 0.5 * k), hex(0x4d7cc0), M.MYK, { sides: 5 });
  });
  mesh('nakenhale', (m) => { m.sphere(0.02, 0.0, 0, 0.032, HUD, M.MYK, { a: 12, b: 9 }); blad(m, [0, 0.01, 0], [-0.9, 0.42, 0.1], [0, 0, 1], [0, 1, 0], 0.1, 0.016, [1, 1, 1], hex(0xdfe8f4)); });
  mesh('nakenarm', (m) => { m.tube([[0.035, 0.004, -0.03], [0.05, 0.012, 0.08], [0.045, 0.008, 0.2], [0.02, 0, 0.27]], (k) => 0.027 - 0.011 * k, HUD, M.MYK, { sides: 10 }); for (let i = 0; i < 9; i++) m.sphere(0.02, 0.01, 0.02 + i * 0.026, 0.0065, mix(HUD, [1, 0.9, 0.84], 0.4), M.MYK, { a: 6, b: 5 }); });
  mesh('nakenhand', (m) => { m.tube([[0.02, 0, -0.01], [0.01, 0, 0.09], [-0.015, 0, 0.16]], (k) => 0.018 - 0.008 * k, HUD, M.MYK, { sides: 8 }); m.tube([[0.02, 0, 0.0], [0.045, 0.01, 0.045]], 0.008, HUD, M.MYK, { sides: 6 }); });
  mesh('nakenbrett', (m) => { m.tube([[0.08, 0.04, 0.075], [0.0, 0.015, 0.108], [-0.07, 0.03, 0.1], [-0.03, 0.055, 0.108], [0.02, 0.06, 0.1]], (k) => 0.024 - 0.012 * k, HUD, M.MYK, { sides: 9 }); blad(m, [-0.05, 0.03, 0.115], [-0.93, -0.3, 0.05], [0, 1, 0], [0, 0, 1], 0.14, 0.026, [1, 0.98, 0.94], [1, 1, 1]); });
}
function loftSkulder(m, a, b) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) blad(m, [0.1 - r * 0.055, 0.075 - i * 0.035 - r * 0.006, 0.105 + r * 0.004], [-0.98, -0.12, -0.05], [0, 1, 0], [0, 0, 1], 0.1, 0.026, a, b); }

export const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const ry = (a) => mat(0, 0, 0, 0, 1, 1, 1, a);
export const rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };

// o: x, y (føttene), z, yaw (0 = høyre), pitch, roll, k (størrelse), unge, slag (fase, eller null når vingene er foldet), amp (0 = glir), hode [nikk, vri], penner (0–1), bein
function stilling(o) {
  const k = o.k ?? 1, fly = o.slag !== null && o.slag !== undefined, amp = o.amp ?? 1, f = o.slag || 0, bob = fly ? -0.03 * Math.sin(f - 0.4) * amp : 0;
  const rot = mul(mat(o.x, o.y + 0.155 * k, o.z, 0, k), ry(o.yaw || 0)), B = mul(mul(rot, mat(0, bob, 0, o.pitch || 0)), rx(o.roll || 0));
  const opp = Math.max(0, Math.cos(f)) * amp, a1 = 0.2 + 0.72 * amp * Math.sin(f) + 0.02, a2 = -0.16 * (1 - amp) + 0.62 * amp * Math.sin(f - 1.15) - 0.1 * amp; // hånda henger etter armen og foldes inn på vei opp
  const ving = (sd) => { const A = mul(mul(mul(B, mat(0, 0, 0, 0, 1, 1, sd)), mat(0.075, 0.062, 0.062)), mul(rx(-a1), ry(-0.1 - 0.18 * opp))); return { A, H: mul(mul(A, mat(0, 0, 0.255)), mul(rx(-a2), ry(-0.12 - 0.62 * opp))) }; };
  return { rot, B, ving };
}

// En fjær som har løsnet: den starter der den satt på vingen, bremses av lufta og daler vuggende. o = fuglen idet den slapp, u = sekunder siden, fart = fuglens fart
export function tegnLos(it, o, i, sd, u, fart) {
  const q = penn(i, true), W0 = stilling(o).ving(sd), M0 = q.hand ? W0.H : W0.A, c = [0, 2].map((e) => q.o[e] + q.d[e] * q.len * 0.5), C = [0, 1, 2].map((e) => M0[e] * c[0] + M0[8 + e] * c[1] + M0[12 + e]);
  const s = i * 1.9 + sd, los = Math.min(1, u / 0.5), p = u * 2.7 + s, brems = (1 - Math.exp(-3.2 * u)) / 3.2, sw = 0.16 * los * (Math.sin(p) - Math.sin(s));
  const x = C[0] + fart * brems + sw, y = C[1] + 0.22 * u * Math.exp(-3 * u) - 0.42 * u * los + 0.07 * los * Math.sin(p) ** 2, z = C[2] + sd * 0.25 * (1 - Math.exp(-2 * u));
  const R = mul(mul(mat(0, 0, 0, los * (0.75 * Math.sin(p) + 0.3)), ry(los * (0.5 * u + 0.5 * Math.sin(p * 0.5)))), rx(los * 0.5 * Math.sin(p * 0.7 + 1))), M = [...M0]; M[12] = M[13] = M[14] = 0;
  it('ungepenn' + i, mul(mul(mul(mat(x, y, z), R), M), mat(-c[0], 0, -c[1])), [1, 1, 1, 1]);
}
// Hvilke to fjær som ryker som nummer n
export const ryker = (n) => { const ut = []; for (const sd of [1, -1]) for (let i = 0; i < PENNER; i++) { const t = PENNER * 2 - 1 - tap(i, sd); if (t >= n * 2 && t < n * 2 + 2) ut.push([i, sd]); } return ut; };

export function tegnFugl(it0, o) {
  const pre = o.unge ? 'unge' : 'svale', W = o.farge || [1, 1, 1, 1], x = o.glod ? [o.glod, 0, 0, 1] : undefined, it = (m, M, w) => it0(m, M, w, x), fly = o.slag !== null && o.slag !== undefined, f = o.slag || 0, [nikk, vri] = o.hode || [0, 0], { rot, B, ving } = stilling(o), p = o.unge ? o.penner ?? 1 : 1, D = (navn, a, b = 0) => (p >= a ? pre : p >= b ? 'flekk' : 'naken') + navn; // jo færre fjær, jo mer rosa unge
  it(D('kropp', 0.66, 0.4), B, W); it(D('hode', 0.32, 2), mul(mul(mul(B, mat(o.unge ? 0.185 : 0.235, o.unge ? 0.105 : 0.085, 0)), ry(vri)), mat(0, 0, 0, nikk - (o.pitch || 0) * 0.85)), W);
  it(D('hale', 0.8, 2), mul(B, mat(o.unge ? -0.23 : -0.27, 0.035, 0, fly ? 0.06 * Math.sin(f + 1) : 0.05)), W); if (!fly && o.bein !== false) it(pre + 'bein', mul(rot, mat(0, -0.155, 0)), W);
  const n = Math.round((o.penner ?? 1) * PENNER * 2);
  for (const sd of [1, -1]) {
    if (!fly) { it(D('brett', 0.5, 2), mul(B, mat(0, 0, 0, 0, 1, 1, sd)), W); continue; }
    const { A, H } = ving(sd); it(D('arm', 0.58, 2), A, W); it(D('hand', 0.72, 2), H, W); if (o.unge) for (let i = 0; i < PENNER; i++) if (tap(i, sd) < n) it('ungepenn' + i, penn(i, true).hand ? H : A, W);
  }
}
// Rekkefølgen pennene kommer og går i, spredt mellom vingene
const tap = (i, sd) => ((i * 7) % PENNER) * 2 + (sd > 0 ? 0 : 1);
