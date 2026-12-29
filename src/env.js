// Lyset følger høyden: natt nederst, soloppgang i skyene, og så ut i mørket igjen.
import { hex } from './geo.js';
import { Y } from './hoyde.js';
const h = hex, k = (c, s) => c.map((v) => v * s);
const K = [
  // y, lysretning, lys, omgivelse, underlys, dis, tetthet, senit, horisont, skyer, stjerner, solskive, eksponering, partikkel [type, andel], farge
  { y: Y(0), dir: [-0.45, 0.72, 0.7], sun: k(h(0x7fb2d6), 0.62), amb: k(h(0x3b6a86), 0.42), low: k(h(0x4a3327), 0.30), fog: k(h(0x1d4655), 0.55), fogD: 0.03, z: k(h(0x061220), 0.6), ho: k(h(0x1f5566), 0.6), cl: 0.5, st: 1, di: 0, ex: 1.2, pt: [0, 0.5], pc: k(h(0xffc98a), 0.9) },
  { y: Y(19), dir: [-0.45, 0.72, 0.7], sun: k(h(0x7fb2d6), 0.6), amb: k(h(0x3b6a86), 0.42), low: k(h(0x4a3327), 0.30), fog: k(h(0x1d4655), 0.5), fogD: 0.026, z: k(h(0x061220), 0.6), ho: k(h(0x1f5566), 0.6), cl: 0.5, st: 1, di: 0, ex: 1.2, pt: [0, 0.4], pc: k(h(0xffc98a), 0.9) },
  { y: Y(24), dir: [-0.35, 0.8, 0.75], sun: k(h(0xffc48a), 0.55), amb: k(h(0x7a5a48), 0.42), low: k(h(0x4a3020), 0.38), fog: k(h(0x3c2c28), 0.5), fogD: 0.02, z: k(h(0x071422), 0.6), ho: k(h(0x1f5566), 0.6), cl: 0.5, st: 1, di: 0, ex: 1.25, pt: [0, 0.8], pc: k(h(0xffd9a0), 1) },
  { y: Y(40), dir: [-0.35, 0.8, 0.75], sun: k(h(0xffc48a), 0.55), amb: k(h(0x7a5a48), 0.42), low: k(h(0x4a3020), 0.38), fog: k(h(0x3c2c28), 0.5), fogD: 0.02, z: k(h(0x0a1a2e), 0.7), ho: k(h(0x2a6072), 0.6), cl: 0.5, st: 1, di: 0, ex: 1.25, pt: [0, 0.8], pc: k(h(0xffd9a0), 1) },
  { y: Y(46), dir: [-0.3, 0.75, 0.8], sun: k(h(0xffdca0), 0.6), amb: k(h(0x3f8784), 0.46), low: k(h(0x5a4020), 0.42), fog: k(h(0x1b4a48), 0.5), fogD: 0.02, z: k(h(0x0c2038), 0.8), ho: k(h(0x2f6a80), 0.7), cl: 0.5, st: 1, di: 0, ex: 1.2, pt: [0, 0.9], pc: k(h(0xffe2a0), 1.1) },
  { y: Y(63), dir: [-0.3, 0.75, 0.8], sun: k(h(0xffdca0), 0.6), amb: k(h(0x3f8784), 0.46), low: k(h(0x5a4020), 0.42), fog: k(h(0x1b4a48), 0.5), fogD: 0.02, z: k(h(0x10294a), 0.8), ho: k(h(0x3f7c98), 0.75), cl: 0.6, st: 0.9, di: 0, ex: 1.2, pt: [0, 0.9], pc: k(h(0xffe2a0), 1.1) },
  { y: Y(69), dir: [-0.5, 0.65, 0.7], sun: k(h(0x9cc4ea), 0.72), amb: k(h(0x5b86b4), 0.6), low: k(h(0x2b3b52), 0.5), fog: k(h(0x4a7494), 0.6), fogD: 0.018, z: k(h(0x18355f), 0.8), ho: k(h(0x5d90b0), 0.8), cl: 1.4, st: 0.3, di: 0, ex: 1.12, pt: [1, 1], pc: k(h(0xbfe0ff), 0.8) },
  { y: Y(83), dir: [-0.55, 0.6, 0.7], sun: k(h(0xb4c4ea), 0.8), amb: k(h(0x6c86bc), 0.62), low: k(h(0x4a4560), 0.5), fog: k(h(0x7a84a8), 0.6), fogD: 0.012, z: k(h(0x2a4576), 0.8), ho: k(h(0xa794b4), 0.85), cl: 1.3, st: 0.2, di: 0, ex: 1.1, pt: [1, 0.55], pc: k(h(0xcfe0ff), 0.7) },
  { y: Y(91), dir: [-0.65, 0.5, 0.65], sun: k(h(0xffb09a), 1.0), amb: k(h(0x7f8cc4), 0.66), low: k(h(0x7a4a58), 0.55), fog: k(h(0xd08a90), 0.62), fogD: 0.009, z: k(h(0x40599a), 0.85), ho: k(h(0xf09a8c), 0.9), cl: 1.0, st: 0.1, di: 0.35, ex: 1.06, pt: [0, 0.3], pc: k(h(0xffd0c0), 1) },
  { y: Y(105), dir: [-0.7, 0.45, 0.62], sun: k(h(0xffb884), 1.25), amb: k(h(0x8fa2d8), 0.7), low: k(h(0xa06658), 0.6), fog: k(h(0xf0a888), 0.65), fogD: 0.007, z: k(h(0x3f68bc), 0.8), ho: k(h(0xff9f78), 0.8), cl: 1.0, st: 0, di: 0.7, ex: 0.98, pt: [2, 0.25], pc: k(h(0xfff0d8), 1) },
  { y: Y(122), dir: [-0.72, 0.5, 0.6], sun: k(h(0xffd29a), 1.6), amb: k(h(0xa6c0ee), 0.8), low: k(h(0xd09a78), 0.65), fog: k(h(0xffc48c), 0.6), fogD: 0.006, z: k(h(0x3b7fd0), 0.75), ho: k(h(0xffbe7c), 0.8), cl: 1.0, st: 0, di: 1, ex: 0.92, pt: [2, 0.6], pc: k(h(0xfff6e0), 1.2) },
  // Over skyene: uvær, klar morgen, stratosfæren, nordlys, stjernenatt og til slutt verdensrommet
  { y: Y(126), dir: [-0.6, 0.6, 0.6], sun: k(h(0xc9b4d8), 0.95), amb: k(h(0x7d86b0), 0.66), low: k(h(0x5a4c68), 0.55), fog: k(h(0x8a7f9c), 0.55), fogD: 0.012, z: k(h(0x2c3c66), 0.7), ho: k(h(0xb08a94), 0.7), cl: 1.4, st: 0, di: 0.2, ex: 1.02, pt: [1, 0.25], pc: k(h(0xcfd8ff), 0.8) },
  { y: Y(130), dir: [-0.4, 0.7, 0.65], sun: k(h(0x9db2e6), 0.78), amb: k(h(0x59689a), 0.58), low: k(h(0x3a3556), 0.5), fog: k(h(0x414a6c), 0.5), fogD: 0.02, z: k(h(0x141c38), 0.7), ho: k(h(0x4a5578), 0.65), cl: 1.7, st: 0, di: 0, ex: 1.15, pt: [1, 1], pc: k(h(0xbfd0ff), 0.8) },
  { y: Y(145), dir: [-0.4, 0.7, 0.65], sun: k(h(0x9db2e6), 0.8), amb: k(h(0x6473a4), 0.6), low: k(h(0x453c5c), 0.5), fog: k(h(0x59608a), 0.5), fogD: 0.016, z: k(h(0x1d2a50), 0.75), ho: k(h(0x7a7a9c), 0.7), cl: 1.5, st: 0, di: 0, ex: 1.12, pt: [1, 0.5], pc: k(h(0xbfd0ff), 0.8) },
  { y: Y(151), dir: [-0.72, 0.42, 0.6], sun: k(h(0xffd9a6), 1.55), amb: k(h(0xa9c6ee), 0.78), low: k(h(0xe0b090), 0.66), fog: k(h(0xf4cfae), 0.62), fogD: 0.006, z: k(h(0x4a8cd8), 0.78), ho: k(h(0xffd6a8), 0.85), cl: 0.8, st: 0, di: 1, ex: 0.92, pt: [0, 0.3], pc: k(h(0xfff6e0), 1.1) },
  { y: Y(167), dir: [-0.72, 0.45, 0.6], sun: k(h(0xffe2b8), 1.55), amb: k(h(0x92b8ec), 0.76), low: k(h(0xc8a898), 0.6), fog: k(h(0xc8d4ea), 0.55), fogD: 0.005, z: k(h(0x2a66bc), 0.72), ho: k(h(0xcfe0f4), 0.8), cl: 0.35, st: 0, di: 1, ex: 0.92, pt: [0, 0.3], pc: k(h(0xfff6e0), 1.1) },
  { y: Y(187), dir: [-0.7, 0.5, 0.6], sun: k(h(0xfff0d8), 1.4), amb: k(h(0x6f98dc), 0.66), low: k(h(0x7a88b0), 0.55), fog: k(h(0x6f98d0), 0.45), fogD: 0.004, z: k(h(0x0d2a68), 0.62), ho: k(h(0x7ab0e8), 0.7), cl: 0, st: 0.25, di: 0.9, ex: 0.98, pt: [2, 0.4], pc: k(h(0xe0f0ff), 0.9) },
  { y: Y(193), dir: [-0.5, 0.65, 0.62], sun: k(h(0xa6e8d8), 0.85), amb: k(h(0x4a86a0), 0.6), low: k(h(0x56407a), 0.55), fog: k(h(0x1c4a5c), 0.4), fogD: 0.004, z: k(h(0x04102a), 0.6), ho: k(h(0x1d5a70), 0.55), cl: 0, st: 1.0, di: 0, ex: 1.12, pt: [0, 0.8], pc: k(h(0x9affd0), 1.1) },
  { y: Y(208), dir: [-0.5, 0.65, 0.62], sun: k(h(0xc0c8f8), 0.9), amb: k(h(0x5a6cb0), 0.6), low: k(h(0x6a3c80), 0.55), fog: k(h(0x26305c), 0.4), fogD: 0.004, z: k(h(0x050a26), 0.6), ho: k(h(0x2a3c78), 0.55), cl: 0, st: 1.3, di: 0, ex: 1.12, pt: [0, 0.8], pc: k(h(0xff9ae0), 1.1) },
  { y: Y(214), dir: [-0.5, 0.65, 0.62], sun: k(h(0xc6ccff), 0.95), amb: k(h(0x5a60a8), 0.58), low: k(h(0x4a3a78), 0.5), fog: k(h(0x1c1e48), 0.35), fogD: 0.003, z: k(h(0x05061c), 0.6), ho: k(h(0x2a2c66), 0.5), cl: 0, st: 1.7, di: 0, ex: 1.14, pt: [0, 0.35], pc: k(h(0xfff0c0), 1.2) },
  { y: Y(230), dir: [-0.6, 0.55, 0.62], sun: k(h(0xe2dcff), 1.15), amb: k(h(0x4c5498), 0.52), low: k(h(0x3c3c78), 0.5), fog: k(h(0x101430), 0.3), fogD: 0.002, z: k(h(0x02030c), 0.5), ho: k(h(0x14204c), 0.45), cl: 0, st: 1.8, di: 0, ex: 1.12, pt: [0, 0.2], pc: k(h(0xfff0c0), 1.2) },
  { y: Y(252), dir: [-0.72, 0.42, 0.62], sun: k(h(0xfff2da), 1.75), amb: k(h(0x5a70b4), 0.5), low: k(h(0x4468b0), 0.6), fog: k(h(0x080c20), 0.25), fogD: 0.002, z: k(h(0x010208), 0.4), ho: k(h(0x0c1a44), 0.4), cl: 0, st: 1.7, di: 0.4, ex: 1.02, pt: [0, 0.2], pc: k(h(0xfff0c0), 1.2) },
];
const DAWN = { dir: [-0.62, 0.62, 0.62], sun: k(h(0xffd8a4), 1.55), amb: k(h(0x9cbbe6), 0.8), low: k(h(0xb48a66), 0.6), fog: k(h(0xf2c39c), 0.68), fogD: 0.012, z: k(h(0x4685d4), 0.8), ho: k(h(0xffc48c), 0.82), cl: 0.9, st: 0, di: 1, ex: 0.94, pt: [0, 0.6], pc: k(h(0xfff0cc), 1.2) };

const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
function blend(a, b, t) { const o = {}; for (const q in a) if (q !== 'y') o[q] = lerp(a[q], b[q], t); o.pt = [(t < 0.5 ? a : b).pt[0], a.pt[0] === b.pt[0] ? lerp(a.pt[1], b.pt[1], t) : (t < 0.5 ? a.pt[1] * (1 - t * 2) : b.pt[1] * (t * 2 - 1))]; return o; }

export function envAt(y, dawn = 0) {
  let i = 0; while (i < K.length - 2 && y > K[i + 1].y) i++;
  const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y)));
  let e = blend(a, b, t * t * (3 - 2 * t));
  if (dawn > 0) e = blend(e, DAWN, dawn * Math.min(1, Math.max(0, (Y(190) - y) / 80))); // i rommet er det alltid natt, også når sola står opp
  return e;
}
