// Race to Handicap 1, versió pública. Les adreces, a race.js.
import { initRace, showRace, isRaceHash } from './ui/race.js?v=0912c4ab';
import { initHonor, refreshHonor } from './ui/honor.js?v=0912c4ab';
import { hideTip } from './ui/shared.js?v=0912c4ab';

const el = (v) => document.getElementById('v-' + v);
function go() {
  const v = location.hash === '#honor' ? 'honor' : 'race';
  hideTip();
  if (v === 'honor') refreshHonor(); else showRace(isRaceHash(location.hash) ? location.hash : '#race');
  ['race', 'honor'].forEach((x) => el(x).classList.toggle('on', x === v));
  document.querySelectorAll('.nav a').forEach((a) => { if (a.hash === '#' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
}
initRace(el('race'));
initHonor(el('honor'));
window.addEventListener('mp-loaded', refreshHonor);
window.addEventListener('hashchange', go);
go();
