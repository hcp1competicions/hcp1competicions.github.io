// HCP1 Match Play Championship: classificació, calendari, sorteig i quadre final.
import { h, nameHTML, fullNameHTML, isJr, oneNameHTML, fmtHcp, rng } from '../core/util.js?v=8aa59d4a';
import { makeDraw, validateDraw } from '../core/draw.js?v=8aa59d4a';
import { standings, buildBracket, SCORES, KO_SCORES } from '../core/matchplay.js?v=8aa59d4a';
import { MP_CATS, mpPlayers, samplePlayers, mpPots, randomResult } from '../core/demo.js?v=8aa59d4a';
import { arrange, toPlayer, markDup, canDraw, minPlayers } from '../core/roster.js?v=8aa59d4a';
import { signups, signupsReady, onSignups } from './signup.js?v=8aa59d4a';
import { DRAFT } from '../core/seasons.js?v=8aa59d4a';
import { mpRulesHTML } from './rules.js?v=8aa59d4a';
import { $, $$, state, onAdmin, confirmBox, icon, moveHTML } from './shared.js?v=8aa59d4a';

const MP_YEARS = ['2027']; // el Match Play comença el 2027; cada temporada nova s'afegeix aquí amb les seves dades
const store = {};
const ui = { cat: 'absoluta', tab: null, round: null, open: null }; // round null: la primera jornada amb partits pendents. tab null: la que toca segons la fase
let root;

function cat() { return store[ui.cat]; }

// El sorteig genera els partits, els partits la classificació, i la classificació el quadre.
const matches = (s) => s.draw?.matches || [];
const played = (s) => Object.keys(s.results).length;
const leagueDone = (s) => !!s.draw && played(s) === matches(s).length;
const phaseTab = (s) => (!s.draw ? (DRAFT ? 'sorteig' : 'taula') : leagueDone(s) ? 'quadre' : 'taula');
const noDraw = () => !DRAFT && !cat().draw; // a la web pública, sorteig pendent
const curTab = () => ui.tab || phaseTab(cat());

// Dos jugadors amb el mateix nom i cognoms porten l'hàndicap al costat.
const dupTag = (p) => (p.dup ? ` <small class="dup">${fmtHcp(p.hcp)}</small>` : '');
// Al quadre només hi va el primer cognom; si dos jugadors hi coincideixen, s'hi afegeix la inicial del segon.
const shortBracketName = (s, p) => (isJr(p) ? oneNameHTML(p) : p.last2 && !p.dup && s.players.some((q) => q !== p && q.name === p.name && !isJr(q)) ? fullNameHTML({ ...p, last2: p.last2.replace(/(\S)\S*$/, '$1.') }) : nameHTML(p.name) + dupTag(p));
const pName = (p) => fullNameHTML(p) + dupTag(p);

export function initMatchPlay(el) {
  root = el;
  for (const c of MP_CATS) {
    store[c.id] = { conf: c, draw: null, results: {}, ko: {}, pending: null, show: null, sim: null };
    setRoster(store[c.id]);
  }
  render();
  onAdmin(() => render());
  onSignups(() => { MP_CATS.forEach((c) => setRoster(store[c.id])); if (save.state !== 'loading') { render(); window.dispatchEvent(new Event('mp-loaded')); } });
  loadSaved();
}

// Jugadors de la categoria. Un sorteig fet conserva els seus, encara que després canviï la llista
// (només s'hi actualitza el nom). Sense sorteig, surten de les inscripcions; i mentre no n'hi ha cap,
// de la llista de prova del rànquing.
function setRoster(s) {
  if (s.pending) return;
  const list = signups();
  let players, pots;
  if (s.draw?.players) {
    const now = new Map(list.map((r) => [r.id, r]));
    players = s.draw.players.map((p) => (now.has(p.id) ? { ...toPlayer(now.get(p.id)), hcp: p.hcp } : { ...p }));
    pots = s.draw.pots;
  } else if (!s.draw && list.length) {
    players = arrange(list).cats[s.conf.id].players.map(toPlayer);
  } else players = DRAFT ? mpPlayers(s.conf) : [];
  s.sample = s.draw ? !!s.draw.sample : !list.length;
  s.players = markDup(players);
  s.byId = new Map(players.map((p) => [p.id, p]));
  s.pots = pots || mpPots(players);
  if (!s.draw) s.show = null;
}

// En entrar a la secció s'obre la pestanya de la fase actual.
export function openMatchPlay() { stopAuto(); ui.tab = null; render(); }

// Per a la pàgina d'inscripcions: 'sample' si el sorteig fet és amb la llista de prova.
export const drawKind = (id) => (store[id]?.draw ? (store[id].draw.sample ? 'sample' : 'real') : null);

export function mpSummary() {
  return MP_CATS.map((c) => { const s = store[c.id]; return { label: c.label, count: s.players.length, drawn: !!s.draw, done: played(s), total: matches(s).length }; });
}
export function mpChampions() {
  // Campió i finalista de cada categoria. Ni les simulacions ni els sorteigs amb la llista de prova compten.
  return Object.fromEntries(MP_CATS.map((c) => {
    const s = store[c.id], id = s.sim || drawKind(c.id) !== 'real' ? null : koFinal(s);
    if (!id) return [c.id, {}];
    const { b } = koSlots(s), f = b.rounds.at(-1)[0];
    return [c.id, { champion: s.byId.get(id), runnerUp: s.byId.get(f.A.id === id ? f.B.id : f.A.id) }];
  }));
}

// Fins on ha arribat cada jugador, per al palmarès: { id: { v, note } }. L'Absoluta i la Femenina passen davant de la segona i la tercera.
export function mpReached() {
  const out = {}, NAME = { Vuitens: 'Vuitens de final', Quarts: 'Quarts de final' };
  for (const c of [...MP_CATS].sort((a, b) => ['segona', 'tercera'].includes(a.id) - ['segona', 'tercera'].includes(b.id))) {
    const s = store[c.id];
    if (s.sim || drawKind(c.id) !== 'real') continue;
    const mine = Object.fromEntries(s.players.map((p) => [p.id, 'Fase de grups']));
    if (leagueDone(s)) {
      const { b } = koSlots(s);
      b.rounds.forEach((round, i) => round.forEach((m) => [m.A, m.B].forEach((x) => { if (x) mine[x.id] = NAME[b.format.rounds[i]] || b.format.rounds[i]; })));
      const f = b.rounds.at(-1)[0];
      if (f.res) { mine[f.A.id] = f.res.winner === 'a' ? '1º' : '2º'; mine[f.B.id] = f.res.winner === 'a' ? '2º' : '1º'; }
    }
    const note = c.id === 'segona' || c.id === 'tercera' ? c.label : '';
    for (const id in mine) out[id] ||= { v: mine[id], note };
  }
  return out;
}

/* ------------------------- DESAR ------------------------- */
// Un document per categoria: matchplay/<categoria>. Les simulacions no es desen mai.
const save = { db: null, state: 'loading' }; // loading | ready | off | error
let queue = Promise.resolve();
const SAVE_TEXT = { loading: 'Carregant les dades desades…', ready: 'Els canvis es desen sols', saving: 'Desant…', saved: 'Desat', off: 'Els canvis no es desaran en aquesta visita', error: 'No s\'ha pogut desar. Recarrega la pàgina abans de continuar.' };
function saveNote(k) { save.note = k; const n = root && $('#mpSave', root); if (n) n.textContent = SAVE_TEXT[k]; }

async function loadSaved() {
  let late = false;
  const timer = setTimeout(() => { late = true; save.state = 'off'; saveNote('off'); render(); }, 10000);
  try {
    let docs, db = null;
    if (DRAFT) {
      db = window.claude?.use ? await window.claude.use('db') : null;
      if (!db) throw new Error('sense base de dades');
      const [snap] = await Promise.all([db.collection('matchplay').get(), signupsReady]);
      if (snap.metadata?.fromCache) throw new Error('només memòria cau');
      docs = snap.docs.map((d) => [d.id, d.data()]);
    } else docs = Object.entries(await (await fetch('data/matchplay.json', { cache: 'no-cache' })).json()); // {categoria: sorteig desat}
    if (late) return;
    docs.forEach(([id, v]) => {
      const s = store[id];
      if (!s || !v?.seed) return;
      const ms = v.matches.map((m) => ({ ...m }));
      const players = v.players ? v.players.map((p) => ({ ...p })) : samplePlayers(s.conf);
      const own = { players, pots: v.pots ? v.pots.map((p) => [...p.ids]) : mpPots(players) };
      if (!validateDraw(own.pots, ms).ok) throw new Error('el sorteig desat no quadra amb els jugadors');
      s.draw = { seed: v.seed, matches: ms, sample: v.players ? !!v.sample : true, ...own };
      s.results = JSON.parse(JSON.stringify(v.results || {}));
      s.ko = JSON.parse(JSON.stringify(v.ko || {}));
    });
    MP_CATS.forEach((c) => setRoster(store[c.id]));
    save.db = db; save.state = save.note = db ? 'ready' : 'off';
  } catch (e) {
    if (late) return;
    save.state = 'off'; save.note = 'off';
  } finally { clearTimeout(timer); }
  render();
  window.dispatchEvent(new Event('mp-loaded'));
}

function persist(s) {
  if (s.sim || save.state !== 'ready') return;
  const data = JSON.parse(JSON.stringify(s.draw ? { seed: s.draw.seed, matches: s.draw.matches, results: s.results, ko: s.ko, sample: !!s.draw.sample, players: s.players, pots: s.pots.map((ids) => ({ ids })) } : { seed: null }));
  saveNote('saving');
  queue = queue.then(() => save.db.doc('matchplay/' + s.conf.id).set(data)).then(() => { if (save.state === 'ready') saveNote('saved'); })
    .catch(() => { save.state = 'error'; saveNote('error'); });
}

// Simulació: omple els resultats que falten sense tocar els reals, que es recuperen en treure-la.
function simulate(s) {
  if (!s.sim) s.sim = { results: { ...s.results }, ko: { ...s.ko } };
  const rand = rng('sim' + Date.now());
  matches(s).forEach((m) => { if (!s.results[m.id]) s.results[m.id] = randomResult(rand); });
  ui.tab = null; render();
}
function endSim(s) { s.results = s.sim.results; s.ko = s.sim.ko; s.sim = null; ui.tab = null; render(); }

// Les quatre categories, com els botons del rànquing de la Race.
function catBar(extra = '') {
  return `<div class="panel-h"><div class="seg" role="group" aria-label="Categoria">${MP_CATS.map((k) => `<button type="button" data-mcat="${k.id}" aria-pressed="${k.id === ui.cat}">${k.label}</button>`).join('')}</div>${extra || (cat().conf.range ? `<span class="mp-range">${cat().conf.range}</span>` : '')}</div>`;
}
function bindCats() {
  $$('[data-mcat]', root).forEach((b) => (b.onclick = () => { stopAuto(); ui.tab = curTab(); ui.cat = b.dataset.mcat; ui.open = null; render(); }));
}

function render() {
  const s = cat(), c = s.conf, tab = curTab();
  root.innerHTML = `
  <div class="top"><div class="wrap">
    <div class="sec-head">
      <div class="kicker light">Enfrontaments directes</div>
      <h1>Match Play de HCP1</h1>
      <p>Tres jornades de fase lliga i quadre final.</p>
    </div>
    <label class="year"><span>Temporada</span><select id="mpYear">${MP_YEARS.map((y) => `<option>${y}</option>`).join('')}</select></label>
  </div></div>
  <div class="wrap">
    <div class="subtabs" role="tablist">
      ${[['taula', 'Classificació'], ['partits', 'Partits'], ['quadre', 'Quadre<span class="nv"> final</span>'], ['regles', 'Reglament'], ['sorteig', 'Sorteig']].map(([id, l]) => `<button role="tab" type="button" data-tab="${id}" aria-selected="${tab === id}">${l}</button>`).join('')}
    </div>
    ${s.sim ? `<div class="mp-sim"><span><b>Simulació.</b> Els resultats que faltaven són inventats i no es desen.</span><button class="btn sm" id="mpEndSim" type="button">Treure la simulació</button></div>` : ''}
    ${state.admin && !s.sim ? `<div class="mp-save" id="mpSave" role="status">${SAVE_TEXT[save.note || save.state]}</div>` : ''}
    ${tab === 'quadre' || (tab === 'sorteig' && !(noDraw() && save.state !== 'loading')) ? `<div class="panel race-panel mp-cats">${catBar()}</div>` : ''}
    <div id="mpBody"></div>
  </div>`;
  bindCats();
  $$('[data-tab]', root).forEach((b) => (b.onclick = () => { ui.tab = b.dataset.tab; stopAuto(); render(); }));
  $('#mpEndSim', root)?.addEventListener('click', () => endSim(s));
  if (tab === 'regles') $('#mpBody', root).innerHTML = `<div class="panel rules-box"><h2>Reglament 2027</h2>${mpRulesHTML()}</div>`;
  else if (save.state === 'loading') $('#mpBody', root).innerHTML = '<div class="panel"><p class="empty">Carregant el Match Play…</p></div>';
  else if (tab === 'taula' || tab === 'partits') renderLeague(tab);
  else if (tab === 'sorteig') renderDraw();
  else renderBracket();
}

/* ------------------------- FASE LLIGA ------------------------- */
function zone(pos, count) {
  const [d, p] = count === 36 ? [8, 24] : [4, 12];
  return pos <= d ? 'z-direct' : pos <= p ? 'z-playin' : 'z-out';
}

function renderLeague(tab) {
  const s = cat(), body = $('#mpBody', root);
  const none = `<p class="empty">El Match Play encara no té ${tab === 'taula' ? 'resultats. La classificació sortirà' : 'partits. Les tres jornades sortiran'} aquí després del sorteig.</p>`;
  if (tab === 'taula') {
    body.innerHTML = `<div class="panel race-panel">${catBar(`<div class="legend"><span><i class="z-direct"></i>${s.conf.count === 36 ? 'Vuitens' : 'Quarts'}</span><span><i class="z-playin"></i>Play-in</span><span><i class="z-out"></i>Eliminats</span></div>`)}
      ${s.players.length ? '<table class="rank mp" id="mpTable"></table>' : none}</div>
    <div class="legend-box"><b>Desempat</b> Punts, diferència d'ups, ups a favor i victòries.</div>`;
    bindCats(); if (s.players.length) renderStandings();
    return;
  }
  if (!s.draw) { body.innerHTML = `<div class="panel race-panel">${catBar()}${none}</div>`; bindCats(); return; }
  body.innerHTML = `<div class="panel race-panel mp-cal">${catBar()}
      <div class="ti-seg mp-rd"><div class="seg" role="group" aria-label="Jornada">${[1, 2, 3].map((v) => `<button type="button" data-round="${v}">Jornada ${v}</button>`).join('')}</div></div>
      <div id="mpFix" class="mp-cols"></div>
      ${state.admin ? `<div class="note">Toca el nom del guanyador i tria el resultat. <button class="btn sm" id="mpFill">Simular resultats pendents</button> <button class="btn sm ghost" id="mpClear">Esborrar tots els resultats</button></div>` : ''}</div>`;
  bindCats();
  $$('[data-round]', root).forEach((b) => (b.onclick = () => { ui.round = +b.dataset.round; pickRound(); fitNames(); }));
  $('#mpFill', root)?.addEventListener('click', () => simulate(s));
  $('#mpClear', root)?.addEventListener('click', () => confirmBox('Esborrar resultats', 'S\'esborraran tots els resultats de la fase lliga d\'aquesta categoria.', 'Esborrar', () => { s.results = {}; s.ko = {}; s.sim = null; persist(s); render(); }));
  renderFixtures();
}

// Amb lloc, les tres jornades surten de costat; al mòbil en vertical, només la triada.
const curRound = (s) => ui.round || [1, 2, 3].find((n) => matches(s).some((m) => m.round === n && !s.results[m.id])) || 3;
function pickRound() {
  const n = curRound(cat());
  $$('[data-round]', root).forEach((x) => x.setAttribute('aria-pressed', +x.dataset.round === n));
  $$('.mp-col', root).forEach((x) => x.classList.toggle('on', +x.dataset.j === n));
}

// Una sola línia per nom. Si no hi cap: a l'ordinador s'escurça primer el nom de pila;
// al mòbil, primer el segon cognom, perquè el nom es pugui llegir.
function fitNames() {
  const order = window.innerWidth <= 600 ? ['.ln2', '.fn'] : ['.fn', '.ln2'];
  $$('.b-p .nm, #mpTable .pl, .fx-a, .fx-b', root).forEach((el) => {
    const parts = order.map((q) => $(q, el)).filter(Boolean);
    parts.forEach((x) => { x.dataset.full ||= x.textContent; x.textContent = x.dataset.full; });
    for (const x of parts) {
      if (el.scrollWidth <= el.clientWidth + 1) break;
      x.textContent = x.dataset.full[0] + '.';
    }
  });
}
document.fonts?.ready.then(() => root && fitNames());

// Pujades i baixades: les posicions d'ara comparades amb les d'abans de l'últim partit.
// L'últim és el resultat apuntat més tard; si cap no porta l'hora, el darrer del calendari.
function moves(s, rows) {
  const done = matches(s).filter((m) => s.results[m.id]);
  if (done.length < 2) return new Map();
  const last = done.reduce((x, m) => ((s.results[m.id].at || 0) >= (s.results[x.id].at || 0) ? m : x));
  const { [last.id]: _, ...before } = s.results;
  const was = new Map(standings(s.players, matches(s), before).map((x) => [x.id, x.pos]));
  return new Map(rows.map((x) => [x.id, was.get(x.id) - x.pos]));
}
// Una correcció conserva l'hora del resultat, perquè no passi per ser l'últim partit.
const setResult = (s, id, r) => { s.results[id] = { ...r, at: s.results[id]?.at || Date.now() }; };

function renderStandings() {
  const s = cat();
  const rows = standings(s.players, matches(s), s.results), started = played(s) > 0, mv = moves(cat(), rows);
  const t = $('#mpTable', root);
  t.innerHTML = `<colgroup><col class="c-pos"><col class="c-mv"><col><col class="c-pts"><col class="c-st c-x"><col class="c-st c-x"><col class="c-st c-x"><col class="c-st c-x"><col class="c-dif"><col class="c-rx"></colgroup><thead><tr><th class="pos">Pos</th><th class="mv"><span class="sr">Canvi de posició</span></th><th class="player">Jugador</th><th class="n pts">Pts</th><th class="n x">PJ</th><th class="n x">PG</th><th class="n x">PE</th><th class="n x">PP</th><th class="n">Dif</th><th class="rx">Ratxa</th></tr></thead><tbody>
  ${rows.map((r, i) => {
    const p = s.byId.get(r.id), open = ui.open === r.id;
    return `<tr class="row${i % 2 ? ' alt' : ''}" data-id="${r.id}" tabindex="0" aria-expanded="${open}"><td class="pos"><span class="zb ${started ? zone(r.pos, s.conf.count) : ''}">${started ? r.pos : '–'}</span></td>
      <td class="mv">${moveHTML(mv.get(r.id) || 0)}</td><td class="player"><div class="pl">${pName(p)}</div></td><td class="n pts">${r.pts}</td><td class="n x">${r.pj}</td><td class="n x">${r.pg}</td><td class="n x">${r.pe}</td><td class="n x">${r.pp}</td>
      <td class="n">${r.dif > 0 ? '+' + r.dif : r.dif}</td><td class="rx">${streakHTML(r.id)}</td></tr>
      ${open ? `<tr class="detail"><td colspan="10">${rivalsHTML(r.id, r)}</td></tr>` : ''}`;
  }).join('')}</tbody>`;
  $$('tr.row', t).forEach((tr) => {
    const go = () => { ui.open = ui.open === tr.dataset.id ? null : tr.dataset.id; renderStandings(); };
    tr.onclick = go; tr.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
  fitNames();
}

// Partits d'un jugador, per ordre de jornada, i què hi ha fet: V, E, D o res si encara no s'ha jugat.
const myMatches = (s, id) => matches(s).filter((m) => m.a === id || m.b === id).sort((a, b) => a.round - b.round);
const outcome = (s, m, id) => { const r = s.results[m.id]; return !r ? '' : r.winner === 'as' ? 'E' : (r.winner === 'a' ? m.a : m.b) === id ? 'V' : 'D'; };

// Ratxa: els tres últims partits jugats; els que falten, amb un guió.
function streakHTML(id) {
  const s = cat(), last = myMatches(s, id).map((m) => outcome(s, m, id)).filter(Boolean).slice(-3);
  const NAME = { V: 'victòria', E: 'empat', D: 'derrota' };
  return `<span class="stk" role="img" aria-label="${last.map((x) => NAME[x]).join(', ') || 'Cap partit jugat'}">${[0, 1, 2].map((i) => `<i class="k-${last[i] || 'n'}">${last[i] || '–'}</i>`).join('')}</span>`;
}

function rivalsHTML(id, st) {
  const s = cat(), p = s.byId.get(id), pot = (x) => s.pots.findIndex((q) => q.includes(x)) + 1;
  return `<div class="rivals"><div class="rv-h">Bombo ${pot(id)} · HCP ${fmtHcp(p.hcp)}<span class="rv-t"> · PJ ${st.pj} · PG ${st.pg} · PE ${st.pe} · PP ${st.pp}</span></div>
  ${s.draw ? '' : '<div class="rv-0">Els tres partits sortiran quan s\'hagi fet el sorteig.</div>'}${myMatches(s, id).map((m) => {
    const o = s.byId.get(m.a === id ? m.b : m.a), r = s.results[m.id], k = outcome(s, m, id);
    const sc = (mine) => `<em>${(k === 'V' && mine) || (k === 'D' && !mine) ? h(r.score) : ''}</em>`;
    return `<div class="rv"><span class="rv-j">Jornada ${m.round}<small>Bombo ${pot(o.id)}</small></span>
      <div class="fx k-${k || 'n'}${k ? '' : ' pend'}">${sc(true)}<span class="fx-a${k === 'V' ? ' win' : ''}">${pName(p)}</span><span class="fx-c">${k === 'E' ? '<b class="as-m">AS</b>' : `<i>${k ? '–' : 'vs'}</i>`}</span><span class="fx-b${k === 'D' ? ' win' : ''}">${pName(o)}</span>${sc(false)}</div></div>`;
  }).join('')}</div>`;
}

function renderFixtures() {
  const s = cat();
  const el = $('#mpFix', root);
  el.innerHTML = [1, 2, 3].map((rd) => {
    const ms = s.draw.matches.filter((m) => m.round === rd);
    const done = ms.filter((m) => s.results[m.id]).length;
    return `<section class="mp-col" data-j="${rd}"><div class="fix-j"><span>Jornada ${rd}</span><small>${done} de ${ms.length} jugats</small></div>${ms.map((m, i) => fixRow(m, i % 2)).join('')}</section>`;
  }).join('');
  pickRound();
  $$('[data-win]', el).forEach((b) => (b.onclick = () => { const [id, side] = b.dataset.win.split(':'); const prev = s.results[id]; setResult(s, id, { winner: side, score: prev && prev.winner !== 'as' ? prev.score : '1 UP' }); refreshLeague(); }));
  $$('[data-as]', el).forEach((b) => (b.onclick = () => { setResult(s, b.dataset.as, { winner: 'as', score: 'AS' }); refreshLeague(); }));
  $$('[data-score]', el).forEach((sel) => (sel.onchange = () => { const id = sel.dataset.score; if (sel.value === '') delete s.results[id]; else s.results[id].score = sel.value; refreshLeague(); }));
  fitNames();
}

// La fase lliga ha canviat: el quadre es refà, així que els seus resultats deixen de valer.
function refreshLeague() { const s = cat(); s.ko = {}; persist(s); s_keepScroll(() => { if ($('#mpTable', root)) renderStandings(); if ($('#mpFix', root)) renderFixtures(); }); }
function s_keepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }

function fixRow(m, alt) {
  const s = cat(), r = s.results[m.id], A = s.byId.get(m.a), B = s.byId.get(m.b);
  if (state.admin) {
    const opts = (r && r.winner !== 'as') ? SCORES.map((x) => `<option ${x === r.score ? 'selected' : ''}>${x}</option>`).join('') : '';
    return `<div class="fx admin${alt ? ' alt' : ''}">
      <button class="fx-a${r?.winner === 'a' ? ' win' : ''}" data-win="${m.id}:a" aria-pressed="${r?.winner === 'a'}">${pName(A)}</button>
      <div class="fx-c">${r && r.winner !== 'as' ? `<select data-score="${m.id}" aria-label="Resultat">${opts}<option value="">— esborrar</option></select>` : `<button class="as${r?.winner === 'as' ? ' on' : ''}" data-as="${m.id}">AS</button>`}</div>
      <button class="fx-b${r?.winner === 'b' ? ' win' : ''}" data-win="${m.id}:b" aria-pressed="${r?.winner === 'b'}">${pName(B)}</button></div>`;
  }
  // Un sol resultat a la dreta: al costat del guanyador; si és empat o encara no s'ha jugat, al mig dels dos.
  const cls = (side) => (!r || r.winner === 'as' ? '' : r.winner === side ? ' win' : ' lose');
  return `<div class="fx${r ? '' : ' pend'}${alt ? ' alt' : ''}">
    <span class="fx-a${cls('a')}">${pName(A)}</span><span class="fx-b${cls('b')}">${pName(B)}</span>
    <em class="at-${r ? r.winner : 'no'}">${!r ? 'Per jugar' : r.winner === 'as' ? 'AS' : h(r.score)}</em></div>`;
}

/* ------------------------- SORTEIG ------------------------- */
// Presentació: s.show = {draw, revealed:[{id, shown}], auto}
let autoTimer = null;
function stopAuto() { clearTimeout(autoTimer); autoTimer = null; if (cat()?.show) cat().show.auto = false; }

function activeDraw() { const s = cat(); return s.pending || s.draw; }
function ensureShow() { const s = cat(); if (!s.show || s.show.draw !== activeDraw()) s.show = { draw: activeDraw(), revealed: [], auto: false, history: [] }; return s.show; }

function renderDraw() {
  if (noDraw()) { $('#mpBody', root).innerHTML = `<div class="panel race-panel">${catBar()}<p class="empty">El sorteig del Match Play encara no s'ha fet. Els bombos i els emparellaments sortiran aquí quan es faci, en directe al club.</p></div>`; bindCats(); return; }
  const s = cat(), d = activeDraw(), sh = ensureShow();
  const v = d && validateDraw(s.pots, d.matches);
  const out = new Set(sh.revealed.map((x) => x.id));
  const potIdx = s.pots.findIndex((p) => p.some((id) => !out.has(id)));
  const cur = sh.revealed[sh.revealed.length - 1];
  const waiting = cur && cur.shown < 3;
  const open = !!d || canDraw(s.players.length, s.conf.count); // prou inscrits per sortejar
  const finished = !open || (potIdx === -1 && !waiting);
  $('#mpBody', root).innerHTML = `
  <div class="draw">
    <div class="draw-top">
      <div class="draw-id"><span class="tag ${s.draw && !s.pending ? 'real' : 'demo'}">${s.pending ? 'Sorteig sense confirmar' : s.draw ? 'Sorteig confirmat' : 'Sorteig pendent de fer'}</span>
        ${d ? `<span>Codi de sorteig <b>${h(d.seed)}</b></span>` : ''}</div>
      <div class="draw-ctrl">
        <button class="btn primary" id="drAuto" ${finished ? 'disabled' : ''}>${sh.auto ? icon.pause + 'Pausa' : icon.play + (s.draw && !s.pending ? 'Tornar a veure el sorteig' : sh.revealed.length ? 'Continuar sol' : 'Començar el sorteig')}</button>
        <button class="btn" id="drNext" ${finished ? 'disabled' : ''}>${waiting ? 'Mostrar rival' : 'Següent jugador'}</button>
        <button class="btn" id="drUndo" ${sh.history.length ? '' : 'disabled'}>${icon.undo}Desfer</button>
        <button class="btn" id="drReset" ${sh.revealed.length ? '' : 'disabled'}>${icon.reset}Reiniciar presentació</button>
      </div>
    </div>
    <div class="pots">
      ${s.pots.map((p, i) => `<div class="pot${i === potIdx ? ' active' : ''}"><div class="pot-h"><b>Bombo ${i + 1}</b><span>${p.filter((id) => !out.has(id)).length} de ${p.length}</span></div>
        <div class="balls">${p.map((id) => { const pl = s.byId.get(id); const o = out.has(id); return `<button type="button" class="ball${o ? ' out' : ''}" data-pick="${id}" ${o || !open || i !== potIdx || waiting ? 'disabled' : ''}><span>${fullNameHTML(pl)}</span><small>${fmtHcp(pl.hcp)}</small></button>`; }).join('')}</div></div>`).join('')}
    </div>
    <div class="stage" aria-live="polite">
      ${cur ? stageHTML(cur) : !open ? `<div class="stage-empty"><b>${s.players.length} ${s.players.length === 1 ? 'inscrit' : 'inscrits'} de ${s.conf.count}</b>El sorteig es podrà fer amb la categoria plena, o amb ${minPlayers(s.conf.count) === 24 ? '24 o 30' : '12'} jugadors. <a href="#inscripcions">Anar a inscripcions</a></div>` : `<div class="stage-empty"><b>Tria una papereta del bombo ${potIdx + 1}</b>o prem «Següent jugador» per extreure-la a l'atzar. Primer es buida el bombo 1, després el 2 i el 3.</div>`}
    </div>
    ${finished && s.pending ? `<div class="draw-done"><div><b>Sorteig complet</b><span>${state.admin ? 'Confirma\'l i es crearan els partits i la classificació.' : 'Activa «Gestió», a dalt de tot, per confirmar-lo i crear els partits.'}</span></div>${state.admin ? '<button class="btn primary" id="drPub2" type="button">Confirmar el sorteig</button>' : ''}</div>` : ''}
    <div class="draw-foot">
      <div class="verify"><b>${!v ? 'Com funciona' : v.ok ? icon.check + 'Sorteig verificat' : 'Sorteig amb errors'}</b>
        <ul>${(v?.checks || []).map(([l, ok]) => `<li class="${ok ? 'ok' : 'ko'}">${l}</li>`).join('')}</ul>
        <p>${v ? 'El mateix codi reprodueix exactament els mateixos emparellaments.' : 'Cada jugador es troba amb un rival de cada bombo. En confirmar el sorteig es creen els partits i la classificació, i d\'aquí surt el quadre final.'}</p></div>
      <div class="draw-admin"${DRAFT ? '' : ' hidden'}>
        <b>Gestió del sorteig</b>
        <p>${!state.admin ? 'Activa «Gestió» a la capçalera per confirmar o repetir el sorteig.' : s.pending ? 'Si surts o recarregues abans de confirmar-lo, aquest sorteig es perd.' : s.draw?.sample && signups().length ? 'Aquest sorteig és amb la llista de prova. Esborra\'l per fer servir les inscripcions.' : s.draw ? 'Pots repetir-lo, o esborrar-lo per deixar la categoria a punt per al dia del sorteig.' : 'Comença el sorteig i confirma\'l quan estigui complet.'}</p>
        <div class="row-b"><button class="btn" id="drNew" ${state.admin && canDraw(s.players.length, s.conf.count) ? '' : 'disabled'}>${icon.shuffle}${d ? 'Repetir el sorteig' : 'Generar el sorteig'}</button>
        <button class="btn green" id="drPub" ${state.admin && s.pending ? '' : 'disabled'}>Confirmar el sorteig</button>
        ${s.pending ? `<button class="btn ghost" id="drDiscard" ${state.admin ? '' : 'disabled'}>Descartar</button>` : s.draw ? `<button class="btn ghost" id="drDel" ${state.admin ? '' : 'disabled'}>Esborrar el sorteig</button>` : ''}</div>
      </div>
    </div>
  </div>`;
  $$('[data-pick]', root).forEach((b) => (b.onclick = () => { stopAuto(); pick(b.dataset.pick); }));
  $('#drNext', root).onclick = () => { stopAuto(); step(); };
  $('#drAuto', root).onclick = () => { if (sh.auto) { stopAuto(); renderDraw(); } else { needDraw(); ensureShow().auto = true; renderDraw(); autoTick(); } };
  $('#drUndo', root).onclick = () => { stopAuto(); const last = sh.history.pop(); if (last === 'pick') sh.revealed.pop(); else if (last === 'rival') sh.revealed[sh.revealed.length - 1].shown--; renderDraw(); };
  $('#drReset', root).onclick = () => { stopAuto(); s.show = null; renderDraw(); };
  $('#drNew', root).onclick = () => { stopAuto(); s.pending = newDraw(s); s.show = null; renderDraw(); };
  $('#drDiscard', root)?.addEventListener('click', () => { stopAuto(); s.pending = null; s.show = null; setRoster(s); render(); });
  const confirmDraw = () => {
    const ok = () => { s.draw = { ...s.pending, players: s.players, pots: s.pots, sample: s.sample }; s.pending = null; s.results = {}; s.ko = {}; s.sim = null; s.show = null; ui.tab = null; ui.round = null; persist(s); render(); window.scrollTo(0, 0); };
    if (s.draw) confirmBox('Confirmar el sorteig', 'Aquest sorteig substituirà l\'anterior. El calendari es tornarà a crear i els resultats d\'aquesta categoria s\'esborraran.', 'Confirmar', ok); else ok();
  };
  $('#drPub', root).onclick = confirmDraw;
  $('#drPub2', root)?.addEventListener('click', confirmDraw);
  $('#drDel', root)?.addEventListener('click', () => confirmBox('Esborrar el sorteig', 'S\'esborraran el sorteig, els partits i tots els resultats d\'aquesta categoria.', 'Esborrar', () => { stopAuto(); s.draw = null; s.results = {}; s.ko = {}; s.sim = null; s.show = null; ui.tab = null; setRoster(s); persist(s); render(); }));
}

// El codi és aleatori de veritat: ningú pot saber els emparellaments abans de començar.
function newDraw(s) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = [...crypto.getRandomValues(new Uint8Array(6))].map((n) => abc[n % 32]).join('');
  return makeDraw(s.pots, `2027-${s.conf.id.slice(0, 3).toUpperCase()}-${code}`);
}
function needDraw() { const s = cat(); if (!activeDraw()) { s.pending = newDraw(s); s.show = null; } }

function stageHTML(cur) {
  const s = cat(), d = activeDraw(), p = s.byId.get(cur.id);
  const ms = d.matches.filter((m) => m.a === cur.id || m.b === cur.id);
  const rivals = ms.map((m) => { const o = m.a === cur.id ? m.b : m.a; return { o, round: m.round, pot: s.pots.findIndex((x) => x.includes(o)) }; }).sort((a, b) => a.pot - b.pot);
  return `<div class="stage-p"><small>Bombo ${s.pots.findIndex((x) => x.includes(cur.id)) + 1} · HCP ${fmtHcp(p.hcp)}</small><div class="big">${pName(p)}</div></div>
  <div class="stage-r">${rivals.map((r, i) => i < cur.shown
    ? `<div class="rival in"><small>Bombo ${r.pot + 1}</small><b>${pName(s.byId.get(r.o))}</b></div>`
    : `<div class="rival"><small>Bombo ${r.pot + 1}</small><b>?</b></div>`).join('')}</div>`;
}

function pick(id) {
  needDraw();
  const sh = ensureShow();
  sh.revealed.push({ id, shown: 0 }); sh.history.push('pick');
  renderDraw();
}

// Avança un pas: mostra el següent rival o extreu el següent jugador.
function step() {
  needDraw();
  const s = cat(), sh = ensureShow();
  const cur = sh.revealed[sh.revealed.length - 1];
  if (cur && cur.shown < 3) { cur.shown++; sh.history.push('rival'); renderDraw(); return true; }
  const out = new Set(sh.revealed.map((x) => x.id));
  const pot = s.pots.find((p) => p.some((id) => !out.has(id)));
  if (!pot) return false;
  const left = pot.filter((id) => !out.has(id));
  pick(left[Math.floor(Math.random() * left.length)]);
  return true;
}

function autoTick() {
  const sh = cat().show;
  if (!sh?.auto) return;
  const cur = sh.revealed[sh.revealed.length - 1];
  const delay = !cur || cur.shown === 3 ? 2600 : cur.shown === 0 ? 1300 : 1000;
  autoTimer = setTimeout(() => { if (!step()) { stopAuto(); renderDraw(); return; } autoTick(); }, sh.revealed.length ? delay : 300);
}

/* ------------------------- QUADRE FINAL ------------------------- */
// Sense cap resultat encara no hi ha classificació: el quadre surt amb les posicions buides.
function koSlots(s) {
  const st = played(s) ? standings(s.players, matches(s), s.results) : [];
  const b = buildBracket(s.conf.count);
  const winners = {};
  const resolve = (slot) => (slot.seed ? (st.length ? { id: st[slot.seed - 1].id, seed: slot.seed } : null) : winners[slot.from] ? { id: winners[slot.from], seed: winners[slot.from + ':seed'] } : null);
  b.rounds.forEach((round) => round.forEach((m) => {
    m.A = resolve(m.a); m.B = resolve(m.b);
    const r = s.ko[m.id];
    if (r && m.A && m.B) { const w = r.winner === 'a' ? m.A : m.B; winners[m.id] = w.id; winners[m.id + ':seed'] = w.seed; m.res = r; }
  }));
  return { b, st };
}
function koFinal(s) { const { b } = koSlots(s); const f = b.rounds[b.rounds.length - 1][0]; return f.res ? (f.res.winner === 'a' ? f.A.id : f.B.id) : null; }

function renderBracket() {
  const s = cat();
  const total = matches(s).length, done = played(s);
  const closed = leagueDone(s);
  const { b } = koSlots(s);
  const names = b.format.rounds;
  $('#mpBody', root).innerHTML = `
  <div class="panel"><div class="panel-h"><div><h2>Quadre final ${closed || !done ? '' : '<span class="tag demo">Provisional</span>'}</h2>
    <div class="sub">${closed ? 'Fase lliga tancada · quadre confirmat' : !s.draw ? 'S\'omplirà amb la classificació quan s\'hagi fet el sorteig i es juguin els partits.' : !done ? 'S\'omplirà amb la classificació a mesura que es juguin els partits.' : `Projecció segons la classificació actual · fase lliga ${done} de ${total} partits. No es confirma fins que es tanquin tots els resultats.`}</div></div>
    ${state.admin && s.draw && !closed ? '<button class="btn sm" id="koFill">Simular resta de la fase lliga</button>' : ''}
    <div class="legend"><span><i class="z-direct"></i>Classificats directes</span><span><i class="z-playin"></i>Play-in</span></div></div>
    <div class="bracket-wrap scroll"><div class="bracket" style="--cols:${b.rounds.length}">
      ${b.rounds.map((round, ri) => `<div class="b-col"><div class="b-h">${names[ri]}</div><div class="b-ms">${round.map((m) => koMatch(m, closed, ri)).join('')}</div></div>`).join('')}
      <svg class="b-lines" aria-hidden="true"></svg>
    </div></div>
  </div>
  <div class="legend-box"><b>Play-in</b> ${s.conf.count === 36 ? '9è contra 24è, 10è contra 23è… El 1r juga contra el guanyador del 16è–17è.' : '5è contra 12è… El 1r juga contra el guanyador del 8è–9è.'} Si una eliminatòria arriba empatada al forat 18, es continua al 19, 20, 21… fins que hi hagi guanyador.${state.admin && closed ? ' Toca un nom per marcar-lo com a guanyador.' : ''}</div>`;
  $('#koFill', root)?.addEventListener('click', () => simulate(s));
  $$('[data-ko]', root).forEach((btn) => (btn.onclick = () => { const [id, side] = btn.dataset.ko.split(':'); const prev = s.ko[id]; s.ko[id] = { winner: side, score: prev?.score || '1 UP' }; clearDownstream(s, id); persist(s); renderBracket(); }));
  $$('[data-kos]', root).forEach((sel) => (sel.onchange = () => { s.ko[sel.dataset.kos].score = sel.value; persist(s); renderBracket(); }));
  requestAnimationFrame(() => { drawLines(); fitNames(); });
}

function clearDownstream(s, id) {
  // si canvia un guanyador, els partits posteriors que en depenien queden sense resultat
  const { b } = koSlots(s);
  let ids = [id];
  for (const round of b.rounds) for (const m of round) if (ids.includes(m.a.from) || ids.includes(m.b.from)) { if (s.ko[m.id]) delete s.ko[m.id]; ids.push(m.id); }
}

const ord = (n) => n + ({ 1: 'r', 2: 'n', 3: 'r', 4: 't' }[n] || 'è');
function koMatch(m, closed, ri) {
  const s = cat();
  // Color només a la ronda d'entrada: groc al play-in, verd als directes de la ronda següent; després, gris.
  const seedZone = (seed) => { const z = zone(seed, s.conf.count); return (ri === 0 && z === 'z-playin') || (ri === 1 && z === 'z-direct') ? z : ''; };
  const slot = (x, side, sl) => {
    const label = sl.seed ? `${ord(sl.seed)} classificat` : sl.from.startsWith('pi') ? 'Guanyador play-in' : 'Guanyador';
    if (!x) return `<div class="b-p tbd"><span class="sd ${sl.seed ? seedZone(sl.seed) : ''}">${sl.seed || ''}</span><span>${label}</span><em></em></div>`;
    const p = s.byId.get(x.id), win = m.res && m.res.winner === side;
    const lose = m.res && !win;
    const can = state.admin && closed && m.A && m.B;
    const inner = `<span class="sd ${seedZone(x.seed)}">${x.seed}</span><span class="nm">${shortBracketName(s, p)}</span><em>${win ? h(m.res.score.replace(' forat', '')) : ''}</em>`;
    return can ? `<button class="b-p${win ? ' win' : ''}${lose ? ' lose' : ''}" data-ko="${m.id}:${side}">${inner}</button>` : `<div class="b-p${win ? ' win' : ''}${lose ? ' lose' : ''}${closed ? '' : ' prov'}">${inner}</div>`;
  };
  return `<div class="b-m" data-m="${m.id}" data-from="${[m.a.from, m.b.from].filter(Boolean).join(',')}">
    ${slot(m.A, 'a', m.a)}${slot(m.B, 'b', m.b)}
    ${state.admin && closed && m.res ? `<select class="b-s" data-kos="${m.id}" aria-label="Resultat">${KO_SCORES.map((x) => `<option ${x === m.res.score ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}</div>`;
}

// Línies del quadre: cada partit es connecta amb el partit de la ronda següent.
function drawLines() {
  const br = $('.bracket', root); if (!br) return;
  const svg = $('.b-lines', br), R = br.getBoundingClientRect();
  svg.setAttribute('width', br.scrollWidth); svg.setAttribute('height', br.scrollHeight);
  let d = '';
  $$('.b-m[data-from]', br).forEach((m) => {
    const from = m.dataset.from.split(',').filter(Boolean);
    const t = m.getBoundingClientRect();
    from.forEach((fid) => {
      const f = $(`.b-m[data-m="${fid}"]`, br); if (!f) return;
      const a = f.getBoundingClientRect();
      const x1 = a.right - R.left, y1 = a.top + a.height / 2 - R.top, x2 = t.left - R.left, y2 = t.top + t.height / 2 - R.top, xm = (x1 + x2) / 2;
      d += `M${x1},${y1}H${xm}V${y2}H${x2}`;
    });
  });
  svg.innerHTML = `<path d="${d}"/>`;
}
window.addEventListener('resize', () => { if (!root) return; if (curTab() === 'quadre') drawLines(); fitNames(); });
