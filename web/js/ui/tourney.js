// Pàgina d'un torneig que encara no s'ha jugat (#prova-<any>-<número>): informació, cartell, guanyadors anteriors i inscrits.
// Les dades són a data/tornejos.json ("tots" per a cada torneig i una entrada per la data del primer dia) i la previsió, a data/temps.json.
import { h, fullNameHTML, fmtHcp, fmtWeekend } from '../core/util.js?v=0912c4ab';
import { DRAFT } from '../core/seasons.js?v=0912c4ab';

const TABS = [['info', 'Informació'], ['cartell', 'Cartell'], ['past', 'Guanyadors anteriors'], ['field', 'Inscrits']];
const CAMP = 'https://maps.app.goo.gl/odhdBjkeF4pqK9Uc7';
const DAYS = ['Diumenge', 'Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte'];
const dayName = (d) => { const x = new Date(`${d}T12:00:00`); return `${DAYS[x.getDay()]} ${x.getDate()}`; };
const todo = (what = 'Per confirmar') => (DRAFT ? `<i class="ti-no">${what}</i>` : '');

// Codis de temps de MET Norway, en català, i el dibuix que els toca.
const SKY = [[/thunder/, 'Tempesta', 'rain'], [/snow|sleet/, 'Neu o aiguaneu', 'rain'], [/^light.*rain/, 'Pluja feble', 'rain'], [/^heavy.*rain/, 'Pluja forta', 'rain'], [/rain/, 'Pluja', 'rain'], [/fog/, 'Boira', 'cloud'], [/^cloudy/, 'Ennuvolat', 'cloud'], [/^partly/, 'Sol i núvols', 'part'], [/^fair/, 'Poc ennuvolat', 'part'], [/^clear/, 'Serè', 'sun']];
const CLOUD = '<path d="M10 25h14a5 5 0 0 0 .6-10A8 8 0 0 0 9.4 16 4.6 4.6 0 0 0 10 25z" fill="#c9d5ef" stroke="#0a2064" stroke-width="1.4"/>';
const RAYS = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f5c84b"/><g stroke="#d9a514" stroke-width="1.6" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `<path d="M${(x + c * (r + 2)).toFixed(1)} ${(y + s * (r + 2)).toFixed(1)}L${(x + c * (r + 4.5)).toFixed(1)} ${(y + s * (r + 4.5)).toFixed(1)}"/>`; }).join('')}</g>`;
const DRAW = { sun: RAYS(16, 16, 6.5), part: RAYS(12, 12, 4.5) + CLOUD, cloud: CLOUD, rain: `<g transform="translate(0 -4)">${CLOUD}</g><path d="M12 24l-1.5 4M17 24l-1.5 4M22 24l-1.5 4" stroke="#16307c" stroke-width="1.6" stroke-linecap="round"/>` };
const WIND = ['del nord', 'del nord-est', 'de l\'est', 'del sud-est', 'del sud', 'del sud-oest', 'de l\'oest', 'del nord-oest'];

function weatherHTML(ev, w) {
  const days = [...new Set([ev.start, ev.date])].filter((d) => w?.dies?.[d]).map((d) => [d, w.dies[d]]);
  if (!days.length) return DRAFT || w?.dies ? '<section class="ti-w"><h2>Previsió del temps</h2><p class="ti-none">Sortirà aquí una setmana abans del torneig.</p></section>' : '';
  return `<section class="ti-w"><h2>Previsió del temps</h2><div class="ti-days">${days.map(([d, x]) => {
    const [, text, pic] = SKY.find(([re]) => re.test(x.sim)) || [0, '', 'cloud'];
    return `<div class="panel ti-day"><svg viewBox="0 0 32 32" aria-hidden="true">${DRAW[pic]}</svg><div><h3>${dayName(d)}</h3><p>${text}</p></div><b>${x.max}°<small>${x.min}°</small></b>
      <dl><div><dt>Vent</dt><dd>fins a ${x.vent} km/h, ${WIND[Math.round(x.dir / 45) % 8]}</dd></div><div><dt>Pluja</dt><dd>${x.pluja ? `${String(x.pluja).replace('.', ',')} mm` : 'No se n\'espera'}</dd></div></dl></div>`;
  }).join('')}</div><p class="ti-src">Al camp, de 8 a 18 h. Font: <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.ca" target="_blank" rel="noopener">CC BY 4.0</a>), dades resumides. Actualitzat el ${+w.hora.slice(8, 10)}/${+w.hora.slice(5, 7)} a les ${w.hora.slice(11, 16)}.</p></section>`;
}

function infoTab({ ev, t, weather }) {
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} i ${a.at(-1)}` : a[0]);
  const rows = [
    ['Dates', ev.date ? `${fmtWeekend(ev.start, ev.date)} de ${ev.date.slice(0, 4)}` : ''],
    ['Hores de sortida', (t.hores || []).map(([d, hs]) => `<span class="ti-l">${d}: <b>${list(hs)}</b></span>`).join('')],
    ['Camp', `Escola de Golf HCP1, 18 forats<small>Carretera de Cornellà a Fogars de Tordera, km 7, Sant Vicenç de Montalt · <a href="${CAMP}" target="_blank" rel="noopener" class="ti-go">Com arribar-hi</a></small>`],
    ['Modalitats', t.modalitats && `${h(t.modalitats)}<small>Per a la Race to Handicap 1 compten els resultats individuals.</small>`],
    ['Preu', t.preu && h(t.preu)],
    ['Aperitiu o esmorzar', t.menjar && h(t.menjar)],
    // Un torneig benèfic no té entrega de premis; la resta, premis i sorteig.
    ['Premis', t.benefic === true ? 'Torneig benèfic, sense entrega de premis' : t.benefic === false ? 'Entrega de premis i sorteig' : ''],
    ['Aproximacions', t.aproximacions?.length && `Forats ${list(t.aproximacions)}`],
  ];
  return `${weatherHTML(ev, weather)}<section><h2>El torneig</h2><dl class="panel ti-info">${rows.map(([k, v]) => [k, v || todo()]).filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
}

const posterTab = ({ ev, t }) => (t.cartell ? `<img class="ti-poster" src="${h(t.cartell)}" alt="Cartell del ${h(ev.name)}">` : `<p class="ti-none">El cartell sortirà aquí quan estigui fet.</p>`);

// past: [{ year, cats: [[categoria, nom en HTML]] }], del més recent al més antic. L'últim any és qui defensa el títol.
const pastTab = ({ past }) => (past.length ? `<div class="ti-past">${past.map((x, i) => `<section class="panel"><header><h2>${x.year}</h2>${i ? '' : '<span>Defensen el títol</span>'}</header><dl>${x.cats.map(([l, n]) => `<div><dt>${l}</dt><dd>${n || '–'}</dd></div>`).join('')}</dl></section>`).join('')}</div>` : '<p class="ti-none">Encara no hi ha guanyadors d\'altres anys.</p>');

const fieldTab = ({ t, hcp }) => (t.inscrits?.length ? `<p class="ti-count"><b>${t.inscrits.length}</b> ${t.inscrits.length === 1 ? 'inscrit' : 'inscrits'} a la modalitat individual</p>
  <ol class="panel ti-field">${t.inscrits.slice().sort((a, b) => a.name.localeCompare(b.name, 'ca')).map((p) => `<li><span>${fullNameHTML({ ...p, last2: p.c2 })}</span><small>${hcp(p) == null ? '' : fmtHcp(hcp(p))}</small></li>`).join('')}</ol>` : '<p class="ti-none">La llista d\'inscrits a la modalitat individual sortirà aquí.</p>');

// Les pestanyes sense contingut només es veuen a la web completa (DRAFT).
const has = { info: () => true, cartell: (x) => x.t.cartell, past: (x) => x.past.length, field: (x) => x.t.inscrits?.length };
export function tourneyHTML(x) {
  const tabs = TABS.filter(([k]) => DRAFT || has[k](x)), tab = tabs.some(([k]) => k === x.tab) ? x.tab : 'info';
  return `<div class="crumb"><div class="wrap"><a class="pback" data-back="proves" href="#race">← Calendari ${x.year}</a></div></div>
  <div class="top"><div class="wrap ti-top"><div class="sec-head"><h1>${h(x.ev.name)}</h1><p>${x.ev.i + 1}<sup>a</sup> prova${x.ev.date ? ` · ${fmtWeekend(x.ev.start, x.ev.date)} de ${x.ev.date.slice(0, 4)}` : ''}</p></div>
    ${x.open ? '<button type="button" class="ti-join" data-tjoin>Inscriure-m\'hi</button>' : ''}</div></div>
  <div class="wrap ti">${tabs.length > 1 ? `<div class="subtabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-ttab="${k}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>` : ''}
    ${{ info: infoTab, cartell: posterTab, past: pastTab, field: fieldTab }[tab](x)}</div>`;
}
