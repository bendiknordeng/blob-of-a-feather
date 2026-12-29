// Når du kommer til et nytt område, tones navnet inn mens du spiller videre. Blandes inn i Game.
import { ZONES } from './level.js';
import { BILDE } from './snor.js';
const $ = (id) => document.getElementById(id);
export const klipp = {
  // --- Et nytt område -----------------------------------------------------------------------------
  // Ingen stans og ingen klipp: navnet tegnes i hjørnet, området får sin egen lyd, og du spiller videre hele tiden
  nyttOmraade(i) {
    const s = this.sim; this.nytt = { t: 0, i }; this.pust = 0; this.snd.omraade(i); this.kort(i); this.visSnor(6);
    if (s.cy > 60) this.mutter = { t: 0, x: s.cx + (s.cx > 0 ? -0.7 : 0.7), y: s.cy - 0.1, d: s.cx > 0 ? -1 : 1, T: Math.sqrt((2 * s.cy) / 9.82) };
  },
  omraadeStep(dt) { const n = this.nytt; if (!n) return; if (!['spill', 'pause'].includes(this.mode)) { $('kort').className = ''; this.nytt = null; this.pust = undefined; return; } if (this.mode === 'pause') return; const t0 = n.t; n.t += dt; this.pust = n.t; if (t0 < 4.2 && n.t >= 4.2) $('kort').className = ''; if (t0 < 4.6 && n.t >= 4.6) this.nar.zone(ZONES[n.i].id); if (n.t > 5) { this.nytt = null; this.pust = undefined; } },
  // Navnet på området, bokstav for bokstav, hengt på snoren
  kort(i) {
    const z = ZONES[i], e = $('kort'); e.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${BILDE[z.id]}</svg><b>${[...z.name].map((c, n) => `<i style="--n:${n}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</b><svg class="strek" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 6Q100 18 200 10T400 8"/></svg>`;
    e.className = ''; void e.offsetWidth; e.className = 'vis';
  },
};
