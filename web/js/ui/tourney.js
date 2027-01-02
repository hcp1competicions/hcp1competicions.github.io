// Pàgina d'un torneig, pendent o jugat (#prova-<any>-<número>[-<pestanya>]): informació, el camp, inscrits, live, resultats i palmarès (guanyadors de cada any).
// Les dades són a data/tornejos.json ("tots" per a cada torneig i una entrada per la data del primer dia) i la previsió, a data/temps.json.
import { h, fullNameHTML, fmtHcp, fmtWeekend, parNum, parClass, stableford, toPar } from '../core/util.js?v=7e0d1f41';
import { backHTML } from './shared.js?v=7e0d1f41';
import { resultsHTML } from './event.js?v=7e0d1f41';
import { DRAFT } from '../core/seasons.js?v=7e0d1f41';

const TABS = [['info', 'Info<span class="nv">rmació</span>'], ['camp', 'El camp'], ['field', 'Inscrits'], ['live', 'Live'], ['res', 'Resultats'], ['past', 'Palmarès']];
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
  const card = (body) => `<aside class="ti-w">${head('Previsió del temps')}${body}</aside>`;
  if (!w?.dies) return DRAFT ? card('<p>La previsió és a la web pública, on s\'actualitza sola.</p>') : '';
  const days = [...new Set([ev.start, ev.date])].filter((d) => w.dies[d]).map((d) => [d, w.dies[d]]);
  if (!days.length) return card('<p>Sortirà aquí una setmana abans del torneig.</p>');
  const aemet = w.font === 'AEMET';
  return card(`${days.map(([d, x]) => {
    const [, text, pic] = SKY.find(([re]) => re.test(x.sim)) || [0, '', 'cloud'];
    return `<div class="ti-day"><svg viewBox="0 0 32 32" aria-hidden="true">${DRAW[pic]}</svg><div><h3>${dayName(d)}</h3><p>${h(x.text || text)}</p></div><b>${x.max}°<small>${x.min}°</small></b>
      <dl><div><dt>Vent</dt><dd>${x.vent ? `fins a ${x.vent} km/h${x.dir === null ? '' : `, ${WIND[Math.round(x.dir / 45) % 8]}`}` : 'en calma'}</dd></div><div><dt>Pluja</dt><dd>${aemet ? `${x.prob} % de probabilitat` : x.pluja ? `${String(x.pluja).replace('.', ',')} mm` : 'No se n\'espera'}</dd></div></dl></div>`;
  }).join('')}<p class="ti-src">${aemet ? 'Previsió per a Sant Vicenç de Montalt. Font: <a href="https://www.aemet.es/ca/eltiempo/prediccion/municipios/sant-vicenc-de-montalt-id08264" target="_blank" rel="noopener">AEMET</a>.' : 'Al camp, de 8 a 18 h. Font: <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.ca" target="_blank" rel="noopener">CC BY 4.0</a>), dades resumides.'} Actualitzat el ${+w.hora.slice(8, 10)}/${+w.hora.slice(5, 7)} a les ${w.hora.slice(11, 16)}.</p>`);
}

// Icones de les dades del torneig (traç fi, 24 x 24).
const ICON = {
  camp: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  preu: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.300a4.5 4.5 0 1 0 0 7.400M7 10.800h6M7 13.200h6"/>',
  menjar: '<path d="M5 4h14l-7 8zM12 12v8M8 20h8M8 7.500h8"/>',
  premis: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H5c0 3 1 4.5 3.3 4.500M16 5.500h3c0 3-1 4.5-3.3 4.500M12 13v4M8.5 20h7M12 17v3"/>',
  modalitats: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.500c0-3.5 2.5-5.5 6-5.500s6 2 6 5.500M15.5 5.200a3.2 3.2 0 0 1 0 5.600M17.5 14.400c2.2.7 3.5 2.5 3.5 5.1"/>',
  aproximacions: '<path d="M9 19V4l9 3.500L9 11"/><ellipse cx="10" cy="19.5" rx="6" ry="1.5"/>',
};
const MONTHS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];

const deMonth = (d) => { const m = MONTHS[d.slice(5, 7) - 1]; return /^[ao]/.test(m) ? `d'${m}` : `de ${m}`; };
// "2 i 3 de gener de 2027", o el format curt si el cap de setmana canvia de mes.
const longDates = (a, b) => (!a || a === b ? `${+b.slice(8)} ${deMonth(b)}` : a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)} i ${+b.slice(8)} ${deMonth(b)}` : fmtWeekend(a, b)) + ` de ${b.slice(0, 4)}`;

// Capçalera de tots els requadres, igual a cada pestanya: títol a l'esquerra i, si cal, una dada a la dreta.
const head = (title, side = '') => `<h2><span>${title}</span>${side ? `<small>${side}</small>` : ''}</h2>`;

function infoTab({ ev, t, weather, over }) {
  const days = [...new Set([ev.start, ev.date])].filter(Boolean).map((d) => {
    const x = new Date(`${d}T12:00:00`), name = DAYS[x.getDay()], hs = (t.hores || []).find(([k]) => k === name)?.[1];
    return `<div class="ti-dt"><div class="ti-date"><b>${x.getDate()}</b><span>${MONTHS[x.getMonth()]}</span></div><div><h3>${name}</h3>${hs ? `<p>${hs.map((k) => `<span>${k} h</span>`).join('')}</p>` : over ? '' : '<em>Hores per confirmar</em>'}</div></div>`;
  }).join('');
  // Sis caselles iguals: títol i un parell de línies, cada una amb el nom a l'esquerra i la dada al costat.
  const rows = (l) => l.map(([k, v, note]) => `<p><span>${k}</span>${v ? `<span>${v}${note ? ` <small>${note}</small>` : ''}</span>` : ''}</p>`).join('');
  const tile = (k, label, l) => (over && !l?.length ? '' : `<div class="ti-c ti-k-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><div><h3>${label}</h3>${l?.length ? rows(l) : '<p><span>Per confirmar</span></p>'}</div></div>`);
  const text = (l) => l?.map((x) => x.map((v) => h(v).replace(/[Ii]nferior, superior/, (m) => `<span class="ti-lg">${m}</span><span class="ti-sm">${m[0]}nf., sup.</span>`)));
  const cards = [
    tile('preu', 'Preu', t.preu && [['Abonats', h(t.preu.abonats)], ['No abonats', h(t.preu.general)]]),
    tile('modalitats', 'Modalitats', text(t.modalitats)),
    tile('premis', 'Categories', text(t.categories)),
    tile('menjar', 'En acabar el torneig', t.acabar?.map((x) => [h(x)])),
    tile('aproximacions', 'Aproximacions', t.aproximacions?.length && [['Forats', `<span class="ti-holes">${t.aproximacions.map((n) => `<i>${n}</i>`).join('')}</span>`]]),
    tile('camp', 'Camp', [[`HCP1, 18 forats${CARDS[t.mides] ? `, mides ${t.mides}` : ''}`], [`<a href="${CAMP}" target="_blank" rel="noopener" class="ti-go">Com arribar-hi</a>`]]),
  ].join('');
  const w = over ? '' : weatherHTML(ev, weather); // la previsió, només fins que es juga
  return `<div class="ti-grid${w ? '' : ' one'}"><div class="ti-stack"><section class="ti-box">${head('Dies i hores de sortida')}<div class="ti-when">${days || todo()}</div></section>
    <section class="ti-box">${head('El torneig')}<div class="ti-cards">
    ${cards}
    </div></section></div>${w}</div>`;
}


// past: [{ year, cats: [[categoria, nom en HTML, resultat ("-3", "E", "+2")]] }], del més recent al més antic.
// Un quadre per categoria i una fila per any, del primer a l'últim: resultat en vermell sota par, verd al par i blau sobre par, i punts stableford.
function pastTab({ past }) {
  if (!past.length) return '<p class="ti-none">Els guanyadors dels altres anys sortiran aquí.</p>';
  const years = past.slice().reverse(), cats = [...new Set(past.flatMap((x) => x.cats.map(([c]) => c)))];
  return `<div class="ti-past">${cats.map((c) => `<section class="ti-box">${head(h(c))}<table><thead><tr><th scope="col" class="yr">Any</th><th scope="col">Guanyador${/femen/i.test(c) ? 'a' : ''}</th><th scope="col">Resultat</th><th scope="col">Punts</th></tr></thead><tbody>${years.map((x) => {
    const [, name, r] = x.cats.find(([k]) => k === c) || [], n = r ? parNum(r) : NaN, ok = !Number.isNaN(n);
    return name ? `<tr><td class="yr">${x.year}</td><td>${name}</td><td class="${ok ? parClass(n) : ''}">${ok ? toPar(n) : '–'}</td><td>${ok ? stableford(r) : '–'}</td></tr>` : '';
  }).join('')}</tbody></table></section>`).join('')}</div>`;
}

// Inscrits en els tres torns de sempre, un al costat de l'altre; l'hora surt de les hores de sortida del torneig.
const TURNS = [['Dissabte matí', 'Dissabte', 0], ['Dissabte tarda', 'Dissabte', 1], ['Diumenge matí', 'Diumenge', 0]];
function fieldTab({ ev, t, hcp, over }) {
  const all = t.inscrits || [];
  if (over && !all.length) return '<p class="ti-none">D\'aquest torneig no hi ha la llista d\'inscrits.</p>';
  return `<div class="ti-turns">${TURNS.map(([name, day, i]) => {
    const l = all.filter((p) => p.dia === name).sort((a, b) => (hcp(a) ?? 99) - (hcp(b) ?? 99) || a.name.localeCompare(b.name, 'ca')), hour = (t.hores || []).find(([d]) => d === day)?.[1][i], date = day === 'Dissabte' ? ev.start : ev.date;
    return `<section class="ti-box">${head(hour ? `${day} ${hour} h` : name, date && `${+date.slice(8)} ${deMonth(date)}`)}
      <div class="ti-list"><p class="ti-count"><span>${l.length} ${l.length === 1 ? 'inscrit' : 'inscrits'}${t.prova && l.length ? ' de prova' : ''}</span>${l.length ? '<span>HCP</span><span>Tee</span>' : ''}</p>${l.length ? `<ol>${l.map((p) => `<li><span>${fullNameHTML({ ...p, last2: p.c2 })}</span><small>${hcp(p) == null ? '' : fmtHcp(hcp(p))}</small><em>${h(p.tee || '–')}</em></li>`).join('')}</ol>` : ''}</div></section>`;
  }).join('')}</div>`;
}

// Targeta de joc de l'HCP1: [metres, HCP] de cada forat. FCPP, 1.469 m (forat 10, 66 m, confirmat pel club); EPPA, 1.199 m (pitchputt.es).
const CARDS = {
  FCPP: [[60, 16], [66, 18], [69, 5], [79, 10], [72, 13], [94, 4], [79, 14], [70, 9], [64, 17], [66, 12], [71, 15], [94, 8], [70, 11], [83, 3], [90, 6], [108, 2], [116, 7], [118, 1]],
  EPPA: [[60, 16], [66, 15], [57, 8], [61, 17], [72, 9], [57, 13], [79, 3], [70, 2], [64, 14], [62, 4], [67, 11], [75, 10], [70, 7], [55, 6], [66, 12], [85, 1], [60, 18], [73, 5]],
};
function courseTab({ t }) {
  const c = CARDS[t.mides];
  if (!c) return `<div class="ti-box ti-none">${todo()}</div>`;
  const sum = (l) => l.reduce((n, [m]) => n + m, 0), total = sum(c).toLocaleString('de-DE', { useGrouping: 'always' });
  const nine = (from) => { const l = c.slice(from, from + 9); return `<p class="ti-count"><span>${from ? 'Tornada' : 'Anada'}</span><span>${sum(l)} m</span></p><ol class="ti-hs" start="${from + 1}">${l.map(([m, x], i) => `<li><h3>Forat ${from + i + 1}</h3><p><b>${m}<small> m</small></b><small>HCP ${x}</small></p></li>`).join('')}</ol>`; };
  return `<section class="ti-box ti-course">${head(`Mides ${t.mides}`, `${total} m`)}${nine(0)}${nine(9)}</section>`;
}

// Live: la classificació en temps real de la federació, incrustada i retallada (sense la seva capçalera).
// La taula comença a LV.x, LV.y i fa LV.w px. t.live: [{ nom, url, web, alt }]; url és la de l'iframe de pitch.cat
// (/lluis/DetallCompet…) i alt, l'alçada de la taula. L'alçada real no es pot llegir i a l'iPhone les files són més
// altes: s'hi deixa un 15 % de marge.
// scrolling="no" és per a la nitidesa: el Safari pinta a part els iframes que es poden moure i, en ampliar-los, surten borrosos.
const LV = { x: 8, y: 218, w: 665, slack: 1.15, none: 225 };
// Abans de tenir l'enllaç, un missatge; amb l'enllaç, punt vermell i es refresca sola; quan s'acaba (diumenge a les 20 h, o quan ja hi ha
// els resultats, o amb "acabat": true a tornejos.json) queda la classificació final de la federació, sense punt ni refresc.
const nowMadrid = () => new Date().toLocaleString('sv', { timeZone: 'Europe/Madrid' }).slice(0, 16);
const isOver = (ev, t) => ev.played || !!t.acabat || (!!ev.date && nowMadrid() >= `${ev.date} 20:00`);
function liveTab({ ev, t, over }) {
  if (!t.live?.length && t.liveWeb && !over) return `<p class="ti-none">El live es pot seguir a la <a href="${h(t.liveWeb)}" target="_blank" rel="noopener">web oficial ↗</a></p>`; // còpies de Claude: no hi pot entrar cap web de fora
  if (!t.live?.length) return `<p class="ti-none">${over ? 'D\'aquest torneig no hi ha classificació en directe.' : 'El live estarà disponible quan comenci el torneig.'}</p>`;
  return `<div class="ti-stack">${t.live.map((l) => `<section class="ti-box">${head(h(l.nom || ev.name), over ? 'Acabat' : '<i class="lv-dot"></i>En directe')}
    <p class="ti-count"><span>${over ? 'Classificació final de la federació' : 'Resultats provisionals'}</span><a href="${h(l.web)}" target="_blank" rel="noopener">pitch.cat ↗</a></p>
    <div class="lv"${over ? '' : ' data-on'} data-lv="${h(l.url)}" data-alt="${+l.alt}"${l.inici ? ` data-inici="${h(l.inici)}"` : ''}></div></section>`).join('')}</div>`;
}
let lvStop = null;
export function mountLive(root) {
  lvStop?.(); lvStop = null;
  const boxes = [...root.querySelectorAll('.lv')];
  if (!boxes.length) return;
  const draw = (box) => {
    // Amplada sencera al mòbil vertical; ampliada fins a 1,1 en horitzontal i 1,35 a l'ordinador.
    const k = Math.min(box.clientWidth / LV.w, innerWidth < 1000 ? 1.1 : 1.35), H = Math.round((nowMadrid() < (box.dataset.inici || '') ? LV.none : box.dataset.alt) * LV.slack); // abans de "inici" només hi ha el quadre "Sense dades"
    if (!box.firstChild) box.innerHTML = `<div><iframe src="${h(box.dataset.lv)}" title="Classificació de la federació" scrolling="no" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer"></iframe></div>`;
    const d = box.firstChild;
    d.style.cssText = `width:${LV.w * k}px;height:${H * k}px`;
    d.firstChild.style.cssText = `width:${LV.w + 2 * LV.x}px;height:${H + LV.y}px;transform:scale(${k}) translate(${-LV.x}px,${-LV.y}px)`;
  };
  const ro = new ResizeObserver(() => boxes.forEach(draw));
  boxes.forEach((b) => { draw(b); ro.observe(b); });
  // Es recarrega cada 2 minuts mentre es mira i el torneig no s'ha acabat.
  const on = boxes.filter((b) => 'on' in b.dataset);
  const id = on.length && setInterval(() => { if (!document.hidden) on.forEach((b) => { draw(b); b.querySelector('iframe').src = b.dataset.lv; }); }, 120000);
  lvStop = () => { ro.disconnect(); clearInterval(id); };
}

// Resultats oficials (els que compten per a la Race), quan el torneig s'ha jugat. x.results el prepara race.js.
function resTab({ results }) {
  if (!results) return '<p class="ti-none">Els resultats oficials estaran disponibles quan s\'acabi el torneig.</p>';
  return `<section class="ti-box ti-res">${head('Resultats oficials', `${results.res.length} ${{ femenina: 'jugadores', handicap: 'participants' }[results.cat] || 'jugadors'}`)}${resultsHTML(results)}</section>`;
}

export function tourneyHTML(y) {
  const x = { ...y, over: isOver(y.ev, y.t) }, tabs = TABS, tab = tabs.some(([k]) => k === x.tab) ? x.tab : 'info';
  return `<div class="top"><div class="wrap ti-top">${backHTML('proves', `Calendari ${x.year}`)}<div class="sec-head"><p class="ti-n">${x.ev.i + 1}<sup>a</sup> prova · Race to HCP1</p><h1>${h(x.ev.name)}</h1>${x.ev.date ? `<p class="ti-d">${longDates(x.ev.start, x.ev.date)}</p>` : ''}</div>
    ${x.open ? '<button type="button" class="ti-join" data-tjoin>Inscriure-m\'hi</button>' : ''}</div></div>
  <div class="wrap ti">${tabs.length > 1 ? `<div class="subtabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-ttab="${k}" aria-selected="${k === tab}">${k === 'live' && x.t.live?.length && !x.over ? '<i class="lv-dot"></i>' : ''}${l}</button>`).join('')}</div>` : ''}
    ${{ info: infoTab, camp: courseTab, past: pastTab, field: fieldTab, live: liveTab, res: resTab }[tab](x)}</div>`;
}
