// Race to HCP1: capçalera, calendari, classificacions i perfil desplegable.
import { h, fullNameHTML, isJr, oneNameHTML, shortName, secondInitial, hcpValue, fmtHcp, fmtInt, fmtRange, fmtWeekend } from '../core/util.js?v=7e0d1f41';
import { posLabel } from '../core/points.js?v=7e0d1f41';
import { YEARS } from '../core/seasons.js?v=7e0d1f41';
import { rulesHTML } from './rules.js?v=7e0d1f41';
import { playerHTML, findPlayer, playerLink, avatarHTML } from './player.js?v=7e0d1f41';
import { eventLink } from './event.js?v=7e0d1f41';
import { tourneyHTML, mountLive } from './tourney.js?v=7e0d1f41';
import { seasonWinners, byMerit } from '../core/winners.js?v=7e0d1f41';
import { signups, onSignups } from './signup.js?v=7e0d1f41';
import { $, $$, openModal, showTip, hideTip, icon, moveHTML } from './shared.js?v=7e0d1f41';

const CATS = [
  { id: 'scratch', label: 'Scratch masculí', short: 'Scratch masculí' },
  { id: 'femenina', label: 'Scratch femení', short: 'Scratch femení' },
  { id: 'handicap', label: 'HCP indistint', short: 'HCP' },
];
const CAL_CATS = CATS.filter((c) => c.id !== 'handicap'); // al calendari, només els guanyadors scratch
const PAGE = 40, FRESH = { cache: 'no-cache' }; // les dades, sempre l'última versió
// S'obre la temporada 2027 quan ja té resultats.
// S'obre pel calendari mentre la temporada no té resultats; quan en té, per la classificació (ho decideix initRace en carregar les dades).
const ui = { year: YEARS[0], cat: 'scratch', tab: 'proves', auto: true, q: '', open: null, all: false, hash: null, player: null, event: null, pyear: null, pchosen: null, pcat: null };
const sets = Object.fromEntries(YEARS.map((y) => [y, null])); // null = carregant; 'error' = no s'ha pogut carregar
let root, photos = {}, live = {}, tourneys = {}, weather = null;
// Handicap actual de la federació, si l'hem consultat. És només per ensenyar-lo: els desempats van amb el de les proves (r.hcp).
// Títols de cada jugador (els dona el Quadre d'Honor): surten com a siluetes al costat del nom.
let titles = () => ({}), palmares = () => null;
export function setTitles(fn, pal) { titles = fn; palmares = pal; if (root?.innerHTML) (ui.player ? render : renderTable)(); }
const titlesHTML = (list) => (list?.length ? `<span class="tits">${list.map((t) => `<span role="img" title="${t.label}" aria-label="${t.label}">${t.icon}</span>`).join('')}</span>` : '');
const hcpNow = (r) => live[r.id] ?? r.hcp;
const ok = (y) => (sets[y] && sets[y] !== 'error' ? sets[y] : null);
const cur = () => ok(ui.year);

// Adreces de la Race: #jugador-<id> és un perfil, #prova-<any>-<número>[-<pestanya>] la pàgina d'un torneig i #race la resta.
export const isRaceHash = (hash) => /^#(race$|jugador-h\d+$|prova-\d{4}-\d+(-[a-z]+)?$)/.test(hash);
export function showRace(hash) {
  if (root.innerHTML && ui.hash === hash) return;
  let ev = hash.match(/^#prova-(\d{4})-(\d+)(?:-([a-z]+))?$/);
  if (ev && !YEARS.includes(ev[1])) ev = null; // un enllaç vell d'una temporada que aquí no es veu: la classificació
  Object.assign(ui, { hash, player: hash.match(/^#jugador-(h\d+)$/)?.[1] || null, event: ev ? +ev[2] - 1 : null, pyear: ui.year, pchosen: null, pcat: ui.cat, ttab: ev?.[3] || 'info' });
  if (ev) Object.assign(ui, { year: ev[1], tab: 'proves', open: null });
  render();
}

function eventData(ev) {
  const cats = CATS.filter((c) => cur()[c.id].events.some((e) => e.i === ev.i)), cat = (cats.find((c) => c.id === ui.cat) || cats[0]).id;
  return { cats, cat, res: realResults(ev.i, cat) };
}

// El botó de tornar porta a la pestanya que diu, encara que l'última oberta fos una altra.
const bindBack = () => { $('[data-back]', root).onclick = (e) => { ui.tab = e.currentTarget.dataset.back; }; };

// Botó "Inscriure-m'hi": de moment, les inscripcions es fan pel telèfon o el WhatsApp del club.
function showJoin(e) {
  const text = encodeURIComponent(`Hola! Em voldria inscriure al torneig ${e.name}${e.date ? ` (${fmtWeekend(e.start || e.date, e.date)})` : ''}.`);
  openModal(`<div class="confirm join"><h2 id="modalTitle">${h(e.name)}</h2>${e.date ? `<p>${fmtWeekend(e.start || e.date, e.date)}</p>` : ''}
  ${e.start ? `<div class="pl-box" data-places="${e.start}"></div><p class="join-w" data-wait="${e.start}"></p>` : ''}
  <p>Per inscriure-t'hi, contacta amb el club:</p>
  <div class="join-b"><a class="btn primary" href="tel:+34937913001"><small>Telèfon</small>937 913 001</a><a class="btn wa" href="https://wa.me/34698951566?text=${text}" target="_blank" rel="noopener"><small>WhatsApp</small>698 951 566</a></div>
  ${e.start ? `<p class="join-h" data-upd="${e.start}"></p>` : ''}</div>`);
  drawPlaces();
}

// Places lliures de cada torn: 0 en vermell, menys de 10 en groc i la resta en verd. Les escriu el club amb el formulari "Actualitza places";
// un torn sense xifra no surt. Es tornen a llegir cada minut.
let places = {};
function placesHTML(e) {
  const x = isClosed(e) ? {} : places[e.start] || {}, slots = [['Dissabte', '9:30', x.ds], ['Dissabte', '15:00', x.tarda?.n], ['Diumenge', '9:30', x.dg]].filter(([, , n]) => Number.isInteger(n));
  return slots.map(([d, t, n]) => `<span class="pl-c ${n === 0 ? 'no' : n < 10 ? 'few' : 'yes'}"><span class="pl-d"><abbr title="${d}">${d.slice(0, 3)}</abbr> ${t}</span><span class="pl-n"><b>${n}</b><span> ${n === 1 ? 'lliure' : 'lliures'}</span></span></span>`).join('');
}
function drawPlaces() {
  $$('[data-places]').forEach((b) => (b.innerHTML = placesHTML({ start: b.dataset.places })));
  $$('[data-wait]').forEach((b) => (b.textContent = places[b.dataset.wait]?.espera ? 'Hi ha llista d\'espera per als torns complets.' : ''));
  $$('[data-upd]').forEach((b) => { const x = places[b.dataset.upd]; b.textContent = x?.hora ? `Places actualitzades el ${+x.hora.slice(8, 10)}/${+x.hora.slice(5, 7)} a les ${x.hora.slice(11, 16)}` : ''; });
}
const loadPlaces = () => fetch('data/places.json', FRESH).then((r) => (r.ok ? r.json() : {})).then((d) => { places = d; drawPlaces(); }).catch(() => {});

// Guanyadors del mateix torneig cada any (també el que es mira, si ja s'ha jugat), del més recent al més antic.
// "Nom COGNOM COGNOM": els cognoms, escrits en majúscules, en negreta.
const typedName = (n) => n.split(' ').map((w) => (/^[A-ZÀ-Ý·'-]{2,}$/.test(w) ? `<span class="ln">${h(w)}</span>` : h(w))).join(' ');

function pastWinners(name) {
  const keep = ui.year, typed = tourneys.guanyadors?.[name] || {};
  // Escrits a mà a tornejos.json: "guanyadors": { torneig: { any: [[categoria, "Nom COGNOMS", "-3"]] } }. Manen sobre els que surten sols.
  const out = Object.entries(typed).map(([year, cats]) => ({ year, cats: cats.map(([c, n, r]) => [c, n && typedName(n), r]) }));
  // En un torneig no hi ha una categoria única de handicap: dels anys carregats només surten els campions scratch.
  Object.keys(sets).filter((y) => y <= keep && ok(y) && !typed[y]).forEach((y) => {
    ui.year = y;
    const e = cur().scratch.events.find((x) => x.played && x.name === name);
    if (e) out.push({ year: y, cats: CATS.filter((c) => c.id !== 'handicap').map((c) => { const p = champion(e, c.id); return [c.short, p && `<a class="pl" href="${playerLink(p.id)}">${fullNameHTML(p)}</a>`, p && realResults(e.i, c.id).find((r) => r.p.id === p.id)?.score]; }) });
  });
  ui.year = keep;
  return out.sort((a, b) => b.year - a.year);
}

// El torneig amb inscripcions obertes: el primer pendent que no porti "tancat": true a tornejos.json.
const isClosed = (e) => !!tourneys[e.start]?.tancat;
// S'està jugant: del primer dia a l'últim, mentre no hi hagi resultats.
const isOn = (e) => !e.played && !!e.start && e.start <= today() && e.date >= today();
const nextEvent = (evs) => evs.find((e) => !e.played && !isClosed(e) && (!e.date || e.date >= today()));

function renderTourney(ev) {
  root.innerHTML = tourneyHTML({ year: ui.year, ev, tab: ui.ttab, t: { ...tourneys.tots, ...tourneys[ev.start] }, weather, past: pastWinners(ev.name), results: ev.played && eventData(ev), open: nextEvent(cur().scratch.events) === ev, hcp: (p) => live[p.id] ?? p.hcp });
  bindBack();
  mountLive(root);
  $$('[data-ttab]', root).forEach((b) => (b.onclick = () => {
    ui.ttab = b.dataset.ttab;
    // La pestanya queda a l'adreça: en tornar d'un perfil o en compartir l'enllaç, s'obre la mateixa.
    ui.hash = eventLink(ui.year, ev.i, ui.ttab === 'info' ? '' : ui.ttab);
    try { history.replaceState(null, '', ui.hash); } catch { /* sense historial */ }
    render(); $(`[data-ttab="${ui.ttab}"]`, root).focus();
  }));
  fitNames(root);
  $$('[data-evcat]', root).forEach((b) => (b.onclick = () => { ui.cat = b.dataset.evcat; render(); $(`[data-evcat="${ui.cat}"]`, root).focus(); }));
  $('[data-tjoin]', root)?.addEventListener('click', () => showJoin(ev));
}

function renderEvent() {
  const ev = cur()?.scratch.events[ui.event];
  if (ev) ui.cal = ev.played ? 'done' : 'soon';
  if (!ev) { root.innerHTML = `<div class="wrap"><p class="empty">${cur() ? 'Aquesta prova no existeix.' : emptyText()}<br><a href="#race">Torna al calendari</a></p></div>`; return; }
  renderTourney(ev);
}

function renderPlayer() {
  const loaded = Object.fromEntries(Object.keys(sets).filter(ok).map((y) => [y, sets[y]]));
  const p = findPlayer(loaded, ui.player, ui.pyear, ui.pcat, ui.pchosen);
  if (!p) { root.innerHTML = `<div class="wrap"><p class="empty">${Object.values(sets).includes(null) ? 'Carregant…' : 'No hem trobat aquest jugador.'}<br><a href="#race">Torna a la classificació</a></p></div>`; return; }
  root.innerHTML = playerHTML({ ...p, who: { ...p.who, hcp: hcpNow(p.who) } }, loaded, photos, palmares(p.id));
  bindBack();
  $('#plYear', root).onchange = (e) => { ui.pchosen = e.target.value; render(); };
  $$('[data-pcat]', root).forEach((b) => (b.onclick = () => { ui.pcat = b.dataset.pcat; render(); }));
}

export function initRace(el) {
  root = el;
  render();
  document.fonts?.ready.then(() => renderTable()); // les mides dels noms depenen de la lletra
  fetch('data/handicaps.json', FRESH).then((r) => r.json()).then((d) => { live = d.hcp || {}; if (Object.keys(live).length) render(); }).catch(() => {});
  loadPlaces(); setInterval(() => { if (!document.hidden) loadPlaces(); }, 60000);
  [['tornejos', (d) => { tourneys = d; }], ['temps', (d) => { weather = d; }]].forEach(([f, set]) => fetch(`data/${f}.json`, FRESH).then((r) => r.json()).then((d) => { set(d); if (ui.event != null || (f === 'tornejos' && ui.tab === 'proves' && ui.player == null)) render(); }).catch(() => {}));
  fetch('data/fotos.json', FRESH).then((r) => r.json()).then((d) => { photos = d; if (Object.keys(d).length) render(); }).catch(() => {});
  Promise.all(Object.keys(sets).map((y) => fetch(`data/race${y}.json`, FRESH).then((r) => r.json()).then((d) => { sets[y] = build(d); }).catch(() => { sets[y] = 'error'; })))
    .then(() => { if (ok('2027')?.scratch.rows.length && ui.event == null) ui.year = ui.pyear = '2027'; if (ui.auto && ui.event == null && cur()?.scratch.rows.length) ui.tab = 'taula'; addSurnames(); render(); window.dispatchEvent(new Event('mp-loaded')); });
  onSignups(() => { if (addSurnames()) (ui.player || ui.event != null ? render : renderTable)(); });
}

// El segon cognom surt de les inscripcions o, si no, dels resultats de la federació.
function addSurnames() {
  const c2 = new Map(signups().map((r) => [r.id, r.c2]));
  let changed = false;
  Object.keys(sets).flatMap((y) => Object.values(ok(y) || {})).flatMap((c) => c.rows).forEach((r) => { const v = c2.get(r.id) || r.c2 || ''; if ((r.last2 || '') !== v) { r.last2 = v; changed = true; } });
  return changed;
}

// Per a l'inici: la temporada 2027 si ja té resultats; si no, el rànquing del 2026.
export function raceSummary() {
  const evs = ok('2027')?.scratch.events || [], year = ok('2027')?.scratch.rows.length ? '2027' : YEARS[0], rows = ok(year)?.scratch.rows || [];
  return { next: evs.find((e) => !e.played), held: evs.filter((e) => e.played).length, total: evs.length, year, top: rows.slice(0, 5), count: rows.length };
}

// "played" marca les proves disputades; si no hi és, ho són totes. El femení i el handicap porten només les proves que en tenen resultats.
function build(d) {
  const events = d.events.map((name, i) => ({ i, name, start: d.dates?.[i]?.[0] || null, date: d.dates?.[i]?.[1] || null, played: d.played ? !!d.played[i] : true }));
  const part = (c) => buildTable(d[c].events.map((i) => events[i]), d[c].players);
  const out = { scratch: buildTable(events, d.players), femenina: part('femenina'), handicap: part('handicap') };
  // Dins d'un empat a punts, primer qui passaria davant a final d'any.
  Object.entries(out).forEach(([c, t]) => t.rows.sort((a, b) => a.rank - b.rank || byMerit(c)(a, b)));
  // "official" es posa a les dades quan el club tanca la temporada.
  return Object.defineProperty(out, 'official', { value: !!d.official });
}

function buildTable(events, players) {
  const n = events.length, last = events.findLastIndex((e) => e.played);
  const rows = players.map((p) => {
    // Els acumulats es calculen enrere des del total, que és el que porta els decimals exactes.
    let acc = p.total;
    const cum = Array(n);
    for (let i = n - 1; i >= 0; i--) { cum[i] = acc; acc -= p.events[i]?.pts || 0; }
    const first = p.events.findIndex(Boolean);
    const hist = events.map((ev, i) => {
      const e = p.events[i];
      return { ev, result: e ? { rank: e.rank, tied: e.pos.startsWith('T'), points: e.pts, score: e.score, h: e.h } : null, cum: i < first ? 0 : cum[i], overall: null };
    });
    const ranks = p.events.filter(Boolean).map((e) => e.rank);
    return { id: p.id, name: p.name, c2: p.c2, hcp: hcpValue(p.hcp), pts: p.total, pj: p.played, first, hist,
      wins: ranks.filter((x) => x === 1).length, seconds: ranks.filter((x) => x === 2).length, thirds: ranks.filter((x) => x === 3).length, top10: ranks.filter((x) => x <= 10).length };
  });
  // Posició després de cada prova: els empats a punts comparteixen lloc.
  events.forEach((ev, i) => {
    if (!ev.played) return;
    const on = rows.filter((r) => r.first <= i).sort((a, b) => b.hist[i].cum - a.hist[i].cum);
    let prev = null, rk = 0;
    on.forEach((r, k) => { const v = r.hist[i].cum; if (prev === null || prev - v > 0.005) { rk = k + 1; prev = v; } r.hist[i].overall = rk; });
  });
  const size = new Map();
  rows.forEach((r) => { r.rank = r.hist[last].overall; size.set(r.rank, (size.get(r.rank) || 0) + 1); });
  rows.forEach((r) => { r.tied = size.get(r.rank) > 1; const prev = r.hist[last - 1]?.overall; r.move = prev == null ? null : prev - r.rank; });
  rows.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'ca'));
  return { events, rows };
}

function render() {
  if (ui.player) { renderPlayer(); return; }
  if (ui.event != null) { renderEvent(); return; }
  const evs = cur()?.scratch.events || [];
  const TABS = [['taula', 'Classificació'], ['proves', 'Calendari'], ['regles', 'Reglament']];
  root.innerHTML = `
  <div class="top"><div class="wrap">
    <div class="sec-head">
      <div class="kicker light">Ordre de mèrit anual</div>
      <h1>Race to HCP1</h1>
      <p>${ui.year === TRIAL ? 'Temporada de prova, sense premis.' : 'Cada prova suma punts al rànquing anual.'}</p>
    </div>
    <label class="year"><span>Temporada</span><select id="raceYear">${YEARS.map((y) => `<option${y === ui.year ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
  </div></div>
  <div class="wrap">
    <div class="subtabs" role="tablist">
      ${TABS.map(([k, l]) => `<button type="button" role="tab" data-rtab="${k}" aria-selected="${ui.tab === k}">${l}</button>`).join('')}
    </div>
    ${ui.tab === 'taula' ? `
    <div class="panel race-panel">
      <div class="panel-h">
        <div class="seg" role="group" aria-label="Categoria">${CATS.map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === ui.cat}">${c.label.replace(' indistint', '<span class="sg-x"> indistint</span>')}</button>`).join('')}</div>
        <label class="search"><span class="sr">Cerca jugador</span>${icon.search}<input id="raceQ" type="search" placeholder="Cerca jugador/a" autocomplete="off" value="${h(ui.q)}"></label>
      </div>
      <table class="rank race" id="raceTable"></table>
    </div>` : ui.tab === 'premis' ? winnersHTML() : ui.tab === 'regles' ? `<div class="panel rules-box"><h2>Reglament 2027</h2>${rulesHTML()}</div>` : !evs.length ? `<p class="empty">${cur() ? `El calendari del ${ui.year} es publicarà aviat.` : emptyText()}</p>` : calendarHTML(evs)}
  </div>`;
  $('#raceYear', root).onchange = (e) => { Object.assign(ui, { year: e.target.value, open: null, all: false, q: '', cal: null }); render(); };
  $$('[data-cal]', root).forEach((b) => (b.onclick = () => { ui.cal = b.dataset.cal; render(); }));
  $$('[data-join]', root).forEach((b) => (b.onclick = () => showJoin(evs[+b.dataset.join])));
  $$('[data-rtab]', root).forEach((b) => (b.onclick = () => { ui.auto = false; ui.tab = b.dataset.rtab; ui.open = null; render(); }));
  $$('[data-cat]', root).forEach((b) => (b.onclick = () => { ui.cat = b.dataset.cat; ui.open = null; ui.all = false; $$('[data-cat]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); renderTable(); }));
  $('#raceQ', root)?.addEventListener('input', (e) => { ui.q = e.target.value.trim(); ui.all = false; renderTable(); });
  renderTable();
  fitTitles();
}

// Resultats reals d'una prova, per ordre de posició.
const realResults = (i, cat = 'scratch') => cur()[cat].rows.map((r) => ({ p: r, ...r.hist.find((x) => x.ev.i === i)?.result })).filter((r) => r.rank).sort((a, b) => a.rank - b.rank || a.p.name.localeCompare(b.p.name, 'ca'));

// Guanyador d'una prova. Si hi ha empat, al scratch el de handicap més alt i al handicap el de més baix.
function champion(e, cat) {
  const w = cur()[cat].events.some((x) => x.i === e.i) ? realResults(e.i, cat).filter((r) => r.rank === 1).map((r) => ({ p: r.p, h: r.h ?? 0 })) : [];
  return w.sort((a, b) => (cat === 'handicap' ? a.h - b.h : b.h - a.h))[0]?.p;
}

// Nom i primer cognom; amb la inicial del segon si dues persones es dirien igual (els dos Albert ANDRES es distingeixen amb JR).
function oneName(p) {
  const all = Object.values(cur()).flatMap((t) => t.rows);
  const twin = !isJr(p) && all.some((x) => x.id !== p.id && x.name === p.name && !isJr(x));
  return `${oneNameHTML(p)}${twin && p.last2 ? ` <span class="ln">${h(p.last2[0])}.</span>` : ''}`;
}

// La preposició ("3-4 de gener") s'amaga al mòbil en vertical perquè la data càpiga en una fila.
const dateHTML = (e) => fmtWeekend(e.start || e.date, e.date).replace(/ (de |d')/g, ' <i>$1</i>');

// Al mòbil en vertical, el títol va sempre en una fila: si no hi cap, es fa una mica més petit.
function fitTitles() {
  $$('.sc-n').forEach((x) => {
    x.style.fontSize = '';
    for (let px = parseFloat(getComputedStyle(x).fontSize); px > 10 && x.scrollWidth > x.clientWidth; px -= 0.5) x.style.fontSize = `${px}px`;
  });
}
// En girar el mòbil canvia l'amplada: es tornen a ajustar els títols i els noms.
let lastWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastWidth) return;
  lastWidth = innerWidth;
  fitTitles();
  if ($('#raceTable')) renderTable();
});
document.fonts?.ready.then(fitTitles);

// Calendari en dues pestanyes: pròxims i jugats, sempre del primer torneig de l'any a l'últim. Sense cap de pendent, s'obre a jugats.
function calendarHTML(evs) {
  const soon = evs.filter((e) => !e.played), done = evs.filter((e) => e.played), view = ui.cal || (soon.length ? 'soon' : 'done'), list = view === 'soon' ? soon : done;
  const next = nextEvent(evs), mark = evs.find(isOn) || next;
  return `<div class="seg cal-seg" role="group" aria-label="Tornejos">${[['soon', 'Pròxims'], ['done', 'Jugats']].map(([k, l]) => `<button type="button" data-cal="${k}" aria-pressed="${k === view}">${l}</button>`).join('')}</div>
    ${list.length ? `<div class="sched ${view}">
      <div class="sc-row sc-h" aria-hidden="true"><span>Prova</span><span>Data</span><span>Torneig</span>${view === 'done' ? CAL_CATS.map((c) => `<span>${c.short}</span>`).join('') : '<span>Places lliures</span>'}<span></span></div>
      <ol id="raceCal">${list.map((e) => eventRow(e, e === next, e === mark)).join('')}</ol>
    </div>` : `<p class="empty">${view === 'soon' ? `No queden tornejos pendents el ${ui.year}.` : `Encara no s'ha jugat cap torneig el ${ui.year}.`}</p>`}`;
}
// Avui, com a AAAA-MM-DD.
const today = () => new Date().toLocaleDateString('sv', { timeZone: 'Europe/Madrid' });

// La inscripció d'un torneig s'obre quan s'acaba l'anterior: el botó només surt al següent.
function eventRow(e, isNext, isMark) {
  const champ = (c) => {
    const p = e.played && champion(e, c.id);
    return `<div class="sc-c"><small>${c.short}</small>${p ? `<a class="pl" href="${playerLink(p.id)}">${oneName(p)}</a>` : '<div class="pl"><span class="sc-no">–</span></div>'}</div>`;
  };
  return `<li class="sc-row${e.played ? '' : isMark ? ' nextev' : isNext ? '' : ' pend'}"${isMark ? ' aria-current="true"' : ''}>
    <span class="sc-p">${e.i + 1}<sup>a</sup></span><span class="sc-d">${e.date ? dateHTML(e) : ''}</span><a class="sc-n" href="${eventLink(ui.year, e.i)}">${h(e.name)}</a>
    ${e.played ? CAL_CATS.map(champ).join('') : `<div class="pl-box"${e.start ? ` data-places="${e.start}"` : ''}>${placesHTML(e)}</div>`}
    ${e.played ? `<a class="btn sc-b" href="${eventLink(ui.year, e.i, 'res')}" aria-label="Resultats de ${h(e.name)}">${icon.podium}<span>Resultats</span></a>` : e.date && e.date < today() ? '<span class="sc-b sc-st">Resultats aviat</span>' : isClosed(e) ? `<span class="sc-b sc-st">${isOn(e) ? 'En joc' : 'Inscripcions tancades'}</span>` : !isNext ? '<span class="sc-b sc-st">Properament</span>' : `<button type="button" class="sc-b sc-join" data-join="${e.i}" aria-label="Inscriure-m'hi a ${h(e.name)}">Inscriure-m'hi</button>`}</li>`;
}

const emptyText = () => (sets[ui.year] === 'error' ? 'No s\'han pogut carregar les dades. Recarrega la pàgina.' : 'Carregant…');

// El 2026 es va fer servir per provar la Race: es veu qui va quedar davant, però sense premis ni campions.
const TRIAL = '2026';

// Mateixos llocs (5, 3 i 5) i mateix repartiment que una temporada amb premis: així quadra amb el Quadre d'Honor.
function trialHTML() {
  const w = seasonWinners(Object.fromEntries(CATS.map((c) => [c.id, cur()[c.id].rows])));
  return `<div class="legend-box trial"><b>El 2026 ha estat una temporada de prova.</b> No té premis: els punts s'han calculat a final d'any per posar la Race a punt. Els premis comencen amb la temporada 2027 i són al <button type="button" class="lnk" data-rtab="regles">Reglament</button>. Cada jugador surt només en una categoria.</div>
  <div class="wins">${CATS.map((c) => `<section class="panel win"><h2>${c.label}</h2><ol>${w[c.id].map(({ p, place }) => `<li><span class="win-n">${place}</span><div><a class="win-p" href="${playerLink(p.id)}">${oneName(p)}</a></div><span class="win-s">${fmtInt(p.pts)}</span></li>`).join('')}</ol></section>`).join('')}</div>`;
}

// Campions per al Quadre d'Honor: el 2026 (acabat, confirmat pel club) i, després, quan el club tanca la temporada ("official" a les dades).
const closed = (year) => { const s = ok(year); return s && (s.official || year === TRIAL) ? s : null; };
// Posició final d'un jugador a l'scratch de cada temporada acabada.
export const raceFinals = (id) => Object.keys(sets).flatMap((y) => { const s = closed(y), r = s && [s.scratch, s.femenina].map((c) => c.rows.find((x) => x.id === id)).find(Boolean); return r ? [{ y: +y, rank: r.rank, tied: r.tied }] : []; });
export function raceChampions(year) {
  const s = closed(year);
  if (!s) return null;
  const w = seasonWinners(Object.fromEntries(CATS.map((c) => [c.id, s[c.id].rows])));
  return Object.fromEntries(CATS.map((c) => [c.id, w[c.id][0]?.p || null]));
}

function winnersHTML() {
  if (!cur()) return `<p class="empty">${emptyText()}</p>`;
  if (ui.year === TRIAL) return trialHTML();
  if (!cur().scratch.rows.length) return `<div class="win-h"><span class="tag demo">Provisional</span></div><p class="empty">Els guanyadors del ${ui.year} sortiran aquí després de la primera prova.</p>`;
  const w = seasonWinners(Object.fromEntries(CATS.map((c) => [c.id, cur()[c.id].rows])));
  return `<div class="win-h"><span class="tag ${cur().official ? 'real' : 'demo'}">${cur().official ? 'Oficial' : 'Provisional'}</span></div>
  <div class="wins">${CATS.map((c) => `<section class="panel win"><h2>${c.label}</h2><ol>${w[c.id].map((x) => `<li><span class="win-n p${x.place}">${x.place}</span><div><a class="win-p" href="${playerLink(x.p.id)}">${oneName(x.p)}</a><small>${x.prize.label}</small></div><span class="win-s">${fmtInt(x.p.pts)}</span></li>`).join('')}</ol></section>`).join('')}</div>
  <div class="legend-box race-note"><b>Premis no acumulatius:</b> cada jugador rep només el millor premi.</div>`;
}

// Si els dos cognoms no hi caben, el segon es queda en inicial.
function fitNames(box) {
  $$('.pl .ln2', box).forEach((x) => {
    const pl = x.closest('.pl');
    if ([pl, ...pl.children].some((e) => e.clientWidth && e.scrollWidth > e.clientWidth)) x.textContent = secondInitial(x.textContent);
  });
}

const plain = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function renderTable() {
  const t = $('#raceTable', root);
  if (!t) return;
  const data = cur()?.[ui.cat];
  if (!data) { t.innerHTML = `<tbody><tr><td class="empty">${emptyText()}</td></tr></tbody>`; return; }
  if (!data.rows.length) { t.innerHTML = `<tbody><tr><td class="empty">La temporada ${ui.year} encara no té resultats. La classificació sortirà aquí després de la primera prova.</td></tr></tbody>`; return; }
  let rows = data.rows;
  if (ui.q) { const words = plain(ui.q).split(/\s+/); rows = rows.filter((r) => { const n = plain(`${r.name} ${r.last2 || ''}`); return words.every((w) => n.includes(w)); }); }
  const won = titles();
  const shown = ui.all || ui.q ? rows : rows.slice(0, PAGE);
  t.innerHTML = `<colgroup><col class="c-pos"><col class="c-mv"><col><col class="c-hcp"><col class="c-pts"><col class="c-pj"></colgroup><thead><tr><th class="pos">Pos</th><th class="mv"><span class="sr">Canvi de posició</span></th><th class="player">Jugador</th><th class="n">HCP</th><th class="n pts"><abbr title="Race to HCP1 points">R2H points</abbr></th><th class="n pj">Tornejos jugats</th></tr></thead>
  <tbody>${shown.map((r, i) => rowHTML(r, data, i, won[r.id])).join('')}
  ${!ui.all && !ui.q && rows.length > PAGE ? `<tr class="more"><td colspan="6"><button class="btn" id="raceAll">Mostrar tota la classificació (${rows.length})</button></td></tr>` : ''}
  ${!rows.length ? '<tr><td colspan="6" class="empty">Cap jugador coincideix amb la cerca.</td></tr>' : ''}</tbody>`;
  fitNames(t);
  $('#raceAll', root)?.addEventListener('click', () => { ui.all = true; renderTable(); });
  $$('tr.row', t).forEach((tr) => {
    tr.onclick = () => toggle(tr.dataset.id);
    tr.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(tr.dataset.id); } };
  });
  $('.prof-x', t)?.addEventListener('click', () => toggle(ui.open));
  if (ui.open) drawChart(data.rows.find((r) => r.id === ui.open), data);
}

function rowHTML(r, data, i, won) {
  const open = ui.open === r.id;
  return `<tr class="row${i % 2 ? ' alt' : ''}${open ? ' open' : ''}" data-id="${r.id}" tabindex="0" aria-expanded="${open}">
    <td class="pos">${r.tied ? 'T' : ''}${r.rank}</td><td class="mv">${moveHTML(r.move)}</td>
    <td class="player"><div class="pl${won ? ' won' : ''}">${fullNameHTML({ ...r, name: shortName(r.name) })}${titlesHTML(won)}</div></td><td class="n muted">${fmtHcp(hcpNow(r))}</td>
    <td class="n pts">${fmtInt(r.pts)}</td><td class="n pj">${r.pj}</td></tr>
    ${open ? `<tr class="detail"><td colspan="6">${profileHTML(r, data)}</td></tr>` : ''}`;
}

function toggle(id) {
  ui.open = ui.open === id ? null : id;
  renderTable();
  $(`tr.row[data-id="${id}"]`, root)?.focus({ preventScroll: true });
}

function profileHTML(r, data) {
  const boxes = [['Victòries', r.wins], ['Segons llocs', r.seconds], ['Tercers llocs', r.thirds], ['De 4t a 10è', r.top10 - r.wins - r.seconds - r.thirds]];
  const cells = (l) => l.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  return `<div class="prof">
    <button type="button" class="prof-x" aria-label="Tanca la fitxa">×</button>
    <div class="prof-top">
      <div class="prof-id">
        ${avatarHTML(r, photos)}
        <div><h3><a href="${playerLink(r.id)}">${fullNameHTML(r)}</a></h3><div class="meta">HCP ${fmtHcp(hcpNow(r))}</div></div>
      </div>
      <dl class="prof-stats">${cells(boxes)}</dl>
      <dl class="prof-main">${cells([['Posició', posLabel(r.rank, r.tied)], ['R2H points', fmtInt(r.pts)]])}</dl>
    </div>
    <div class="part"><div class="bar" aria-hidden="true"><i style="width:${(r.pj / data.events.length) * 100}%"></i></div><b>${r.pj}/${data.events.length} proves</b></div>
    <div class="chart" id="chart-${r.id}"><svg role="img" aria-label="Evolució de la posició de ${h(r.name)} a l'ordre de mèrit"></svg>
      <div class="chart-k"><span><i class="dot g"></i>No disputada</span><span><i class="dot b"></i>Disputada</span></div></div>
  </div>`;
}

function drawChart(r, data) {
  if (!r) return;
  const box = document.getElementById('chart-' + r.id);
  if (!box) return;
  const svg = box.querySelector('svg');
  const draw = () => {
    const W = box.clientWidth, H = 210, padL = 34, padR = 12, padT = 14, padB = 28;
    const evs = data.events;
    const pts = r.hist.map((x, i) => ({ i, x, rank: x.overall }));
    const ranks = pts.filter((p) => p.rank != null).map((p) => p.rank);
    if (!ranks.length) { svg.innerHTML = ''; return; }
    // Tots els gràfics tenen les mateixes sis línies; només canvia el pas, sempre rodó.
    const worst = Math.max(...ranks);
    const step = [5, 10, 25, 50].find((s) => s * 5 >= worst) || 100;
    const maxR = step * 5;
    const X = (i) => padL + (evs.length === 1 ? 0 : (i * (W - padL - padR)) / (evs.length - 1));
    const Y = (rk) => padT + ((rk - 1) / (maxR - 1)) * (H - padT - padB);
    const ticks = [1]; for (let v = step; v <= maxR; v += step) ticks.push(v);
    const valid = pts.filter((p) => p.rank != null);
    const path = valid.map((p, k) => `${k ? 'L' : 'M'}${X(p.i).toFixed(1)},${Y(p.rank).toFixed(1)}`).join('');
    const labelEvery = W < 420 ? 2 : 1;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = `
      ${ticks.map((v) => `<line x1="${padL}" x2="${W - padR}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${padL - 8}" y="${Y(v) + 4}" class="yl">${v}</text>`).join('')}
      ${evs.map((e, i) => `<text x="${X(i)}" y="${H - 8}" class="xl${e.played ? '' : ' pend'}">${i % labelEvery === 0 || i === evs.length - 1 ? i + 1 : ''}</text>`).join('')}
      <path d="${path}" class="ln"/>
      ${pts.map((p) => {
        if (!p.x.ev.played) return `<circle cx="${X(p.i)}" cy="${H - padB}" r="2.5" class="pd"/>`;
        if (p.rank == null) return '';
        return `<circle cx="${X(p.i)}" cy="${Y(p.rank)}" r="${p.x.result ? 5.5 : 4}" class="${p.x.result ? 'pb' : 'pg'}" data-i="${p.i}" tabindex="0"/>`;
      }).join('')}
      <rect class="hit" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`;
    const hit = svg.querySelector('.hit');
    const near = (clientX) => {
      const rect = svg.getBoundingClientRect(); const x = clientX - rect.left;
      let best = null, bd = 1e9;
      pts.forEach((p) => { if (!p.x.ev.played || p.rank == null) return; const d = Math.abs(X(p.i) - x); if (d < bd) { bd = d; best = p; } });
      return best;
    };
    const tipFor = (p) => {
      const x = p.x, rect = svg.getBoundingClientRect();
      const res = x.result;
      svg.querySelectorAll('circle.act').forEach((c) => c.classList.remove('act'));
      svg.querySelector(`circle[data-i="${p.i}"]`)?.classList.add('act');
      showTip(`<b>${h(x.ev.name)}</b>${x.ev.date ? `<span>${fmtRange(x.ev.start, x.ev.date, true)}</span><br>` : ''}
        ${res ? `Posició a la prova: <strong>${posLabel(res.rank, res.tied)}</strong><br>Resultat: <strong>${h(res.score)}</strong><br>Punts obtinguts: <strong>${fmtInt(res.points)}</strong><br>` : '<span>No disputada</span><br>'}
        Punts acumulats: <strong>${fmtInt(x.cum)}</strong><br>Posició a la Race: <strong>${p.rank}º</strong>`,
        rect.left + X(p.i), rect.top + Y(p.rank));
    };
    hit.onpointermove = (e) => { const p = near(e.clientX); if (p) tipFor(p); };
    hit.onpointerdown = (e) => { const p = near(e.clientX); if (p) tipFor(p); };
    hit.onpointerleave = (e) => { if (e.pointerType === 'mouse') { hideTip(); svg.querySelectorAll('circle.act').forEach((c) => c.classList.remove('act')); } };
    svg.querySelectorAll('circle[data-i]').forEach((c) => { c.onfocus = () => tipFor(pts[+c.dataset.i]); c.onblur = hideTip; });
  };
  draw();
  if (box._ro) box._ro.disconnect();
  box._ro = new ResizeObserver(draw);
  box._ro.observe(box);
}
