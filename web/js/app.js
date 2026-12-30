// Race to HCP1, versió pública. Les adreces, a race.js.
import { initRace, showRace, isRaceHash } from './ui/race.js?v=ccbe352a';
import { initMatchPlay, openMatchPlay } from './ui/matchplay.js?v=ccbe352a';
import { initHonor, refreshHonor } from './ui/honor.js?v=ccbe352a';
import { hideTip } from './ui/shared.js?v=ccbe352a';

const el = (v) => document.getElementById('v-' + v);
function go() {
  const v = ['matchplay', 'honor'].find((x) => location.hash === '#' + x) || 'race';
  hideTip();
  if (v === 'honor') refreshHonor(); else if (v === 'matchplay') openMatchPlay(); else showRace(isRaceHash(location.hash) ? location.hash : '#race');
  ['race', 'matchplay', 'honor'].forEach((x) => el(x).classList.toggle('on', x === v));
  document.querySelectorAll('.nav a').forEach((a) => { if (a.hash === '#' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
}
initRace(el('race'));
initMatchPlay(el('matchplay'));
initHonor(el('honor'));
window.addEventListener('mp-loaded', refreshHonor);
window.addEventListener('hashchange', go);
go();
