// Quadre d'Honor: els campions de cada temporada i el quadre físic del club.
// No s'hi posa mai cap nom a mà: surten de les competicions quan acaben. El que falta queda en blanc.
import { oneNameHTML } from '../core/util.js?v=c5f255cd';
import { posLabel } from '../core/points.js?v=c5f255cd';
import { YEARS } from '../core/seasons.js?v=c5f255cd';
import { raceChampions, raceFinals, setTitles } from './race.js?v=c5f255cd';
import { mpChampions, mpReached } from './matchplay.js?v=c5f255cd';
import { SAMPLE } from './honor-sample.js?v=c5f255cd';
import { $$, icon } from './shared.js?v=c5f255cd';

const TRIAL = 2026, FIRST = 2027, START = +YEARS[0]; // temporada de prova, primera d'oficial i primera que es veu
const ui = { view: String(START) };
let root;

export function initHonor(el) { root = el; render(); setTitles(titlesById, palmaresOf); addEventListener('mp-loaded', () => setTitles(titlesById, palmaresOf)); }
export function refreshHonor() { if (root) render(); }

const seasons = () => Array.from({ length: Math.max(FIRST, new Date().getFullYear() + 1) - START + 1 }, (_, i) => START + i);

// Palmarès d'un jugador a les tres competicions: títols (campió o campiona), millor actuació i altres títols (handicap, segona, tercera).
function palmaresOf(id) {
  const all = seasons().map((y) => ({ y, cs: season(y) })), finals = raceFinals(id), top = Math.min(...finals.map((f) => f.rank));
  return season(FIRST).map((c, i) => {
    const hit = (key) => all.flatMap(({ y, cs }) => (cs[i][key] || []).filter(([, p]) => p?.id === id).map(([l]) => ({ y, l, sample: cs[i].sample })));
    const wins = hit('main'), rest = hit('rest');
    let best = wins.length ? { v: '1º', y: wins.map((w) => w.y) } : null, sample = false;
    if (!i && !wins.length && finals.length) { const f = finals.filter((x) => x.rank === top); best = { v: posLabel(top, f[0].tied), y: f.map((x) => x.y) }; }
    // Match Play: ronda on ha arribat. Club Championship: posició final, o MC si no passa el tall (encara no hi ha resultats de debò).
    const real = i === 1 && mpReached()[id], ex = SAMPLE?.best[[, 'mp', 'cc'][i]]?.[id];
    if (i && !best && real) best = { ...real, y: [FIRST] };
    else if (i && !best && ex) { best = { ...ex, y: [TRIAL] }; sample = true; }
    return { title: c.title, cup: c.cup, wins: wins.length, best, rest: rest.map((x) => `${x.l} ${x.y}`), sample: sample || [...wins, ...rest].some((x) => x.sample) };
  });
}

// Campions i campiones de totes les temporades, per jugador: { h001: [{ label, icon }] }.
function titlesById() {
  const out = {};
  for (const y of seasons()) season(y).forEach((c) => c.main.forEach(([l, p]) => { if (p?.id) (out[p.id] ||= []).push({ label: `${l} ${c.title} ${y}${c.sample ? ' (exemple)' : ''}`, icon: c.sil }); }));
  return out;
}

// main: campió i campiona. rest: la resta, més petits. Els noms, sempre amb un sol cognom i en una fila.
function season(year) {
  const race = raceChampions(String(year)) || {}, trial = year === TRIAL && !!SAMPLE, mp = trial ? SAMPLE.mp : year === FIRST ? mpChampions() : {};
  const cc = trial ? SAMPLE.cc : {}; // el Club Championship encara és una simulació: no dona noms
  return [
    { title: 'Race to Handicap 1', cup: icon.cupRace, sil: icon.silRace, sub: 'Ordre de mèrit anual', main: [['Campió', race.scratch], ['Campiona', race.femenina]], rest: [['Campió handicap', race.handicap]] },
    { title: 'Match Play', cup: icon.cupMatch, sil: icon.silMatch, sub: 'Torneig per eliminatòries', sample: trial, main: [['Campió', mp.absoluta?.champion], ['Campiona', mp.femenina?.champion]], rest: [['Campió segona', mp.segona?.champion], ['Campió tercera', mp.tercera?.champion]] },
    { title: 'Club Championship', cup: icon.cupClub, sil: icon.silClub, sub: 'Campionat del club · Stroke play', sample: trial, main: [['Campió', cc.absoluta], ['Campiona', cc.femenina]], rest: [['Campió segona', cc.segona], ['Campió tercera', cc.tercera]] },
  ];
}

const nameOf = (p) => (p ? oneNameHTML(p) : '');

function boardHTML(year) {
  return `<div class="hq">${season(year).map((c) => `<section class="hq-c"><header>${c.cup}<h2>${c.title}</h2><span>${c.sub}${c.sample ? ' · Exemple' : ''}</span></header>
    <div class="hq-m">${c.main.map(([l, p]) => `<div><small>${l}</small><p>${nameOf(p) || `<i>${year === TRIAL ? '–' : 'Per disputar'}</i>`}</p></div>`).join('')}</div>
    <dl>${c.rest.map(([l, p]) => `<div><dt>${l}</dt><dd>${nameOf(p) || '<i>–</i>'}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
}

// Una fila per temporada, amb la mateixa disposició que tindrà el quadre penjat al club: només campió i campiona scratch.
function wallHTML() {
  const years = Array.from({ length: 10 }, (_, i) => START + i), show = (p) => nameOf(p) || '';
  // Al mòbil en vertical no hi caben sis noms per fila: surt una taula per competició (.wall-v).
  return `<div class="wall"><div class="wall-in">
    <div class="wall-t"><div><img src="assets/logo-hcp1.png" alt=""><b>Quadre d'Honor</b><small>Escola de Golf i Pitch &amp; Putt HCP1</small></div></div>
    <table class="wall-h"><thead><tr><th rowspan="2" aria-label="Temporada"></th>${season(FIRST).map((c) => `<th scope="colgroup" colspan="2"><span>${c.cup}<b>${c.title}</b></span></th>`).join('')}</tr>
      <tr class="wall-l">${season(FIRST).map((c) => c.main.map(([l]) => `<th scope="col">${l}</th>`).join('')).join('')}</tr></thead>
    <tbody>${years.map((y) => `<tr><th scope="row">${y}</th>${season(y).map((c) => c.main.map(([, p]) => `<td>${show(p)}</td>`).join('')).join('')}</tr>`).join('')}</tbody></table>
    ${season(FIRST).map((c, i) => `<table class="wall-v"><thead><tr><th colspan="3"><span>${c.cup.replace(/(id="|url\(#)/g, '$1v-')}<b>${c.title}</b></span></th></tr><tr class="wall-l"><th aria-label="Temporada"></th>${c.main.map(([l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead>
    <tbody>${years.slice(0, 5).map((y) => `<tr><th scope="row">${y}</th>${season(y)[i].main.map(([, p]) => `<td>${show(p)}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}
  </div></div>`;
}

function render() {
  const seg = (attr, now, list) => list.map(([v, l]) => `<button type="button" data-${attr}="${v}" aria-pressed="${String(v) === now}">${l}</button>`).join('');
  root.innerHTML = `
  <div class="top"><div class="wrap">
    <div class="sec-head"><div class="kicker light">Campions del club</div><h1>Quadre d'Honor</h1><p>Els campions de cada temporada.</p></div>
  </div></div>
  <div class="wrap">
    <div class="honor-bar">
      <div class="seg" role="group" aria-label="Vista">${seg('view', ui.view, [...YEARS.map((y) => [y, y]), ['wall', 'Quadre del club']])}</div>
    </div>
    ${ui.view === 'wall' ? wallHTML() : boardHTML(+ui.view)}
    ${ui.view === String(FIRST) || START === FIRST ? '' : `<div class="legend-box race-note"><b>${TRIAL}:</b> ${SAMPLE ? 'els campions de la Race són reals. Els del Match Play i el Club Championship són un exemple.' : 'temporada de prova de la Race, sense premis.'}</div>`}
  </div>`;
  $$('[data-view]', root).forEach((b) => (b.onclick = () => { ui.view = b.dataset.view; render(); }));
}
