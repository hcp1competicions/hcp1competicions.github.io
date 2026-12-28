// Race to Handicap 1, versió pública. Les adreces, a race.js.
import { initRace, showRace, isRaceHash } from './ui/race.js';
import { hideTip } from './ui/shared.js';

function go() {
  hideTip();
  showRace(isRaceHash(location.hash) ? location.hash : '#race');
  window.scrollTo(0, 0);
}
initRace(document.getElementById('v-race'));
window.addEventListener('hashchange', go);
go();
