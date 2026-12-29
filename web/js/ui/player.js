// Perfil d'un jugador: xifres de la temporada, millors resultats, desglossament per temporades i historial.
// sets: { any: { scratch, femenina, handicap } }, tal com els construeix race.js.
import { h, fullNameHTML, initials, fmtHcp, fmtInt, fmtRange, parClass, parNum, stableford } from '../core/util.js?v=650f79c9';
import { posLabel } from '../core/points.js?v=650f79c9';
import { eventLink } from './event.js?v=650f79c9';

const LABEL = { scratch: 'Scratch masculí', femenina: 'Scratch femení', handicap: 'Handicap indistint' };
const BEST = 10; // files de "Millors resultats"
export const playerLink = (id) => `#jugador-${id}`;

// Fila del jugador a cada classificació d'una temporada: { scratch | femenina, handicap }.
function rowsOf(set, id) {
  return Object.fromEntries(Object.keys(LABEL).map((c) => [c, set?.[c].rows.find((r) => r.id === id)]).filter(([, r]) => r));
}

// chosen: temporada triada al selector; pot ser una on encara no ha jugat, i llavors row és null.
export function findPlayer(sets, id, year, cat, chosen) {
  const all = Object.fromEntries(Object.keys(sets).map((y) => [y, rowsOf(sets[y], id)]));
  const years = Object.keys(sets).filter((y) => Object.keys(all[y]).length);
  if (!years.length) return null;
  const y = chosen || (years.includes(year) ? year : years.at(-1));
  const cats = Object.keys(LABEL).filter((c) => years.some((k) => all[k][c])), c = cats.includes(cat) ? cat : cats[0];
  return { id, years, allYears: Object.keys(sets), year: y, cats, cat: c, row: all[y][c] || null, who: all[y][c] || Object.values(all[years.at(-1)])[0], table: sets[y][c] };
}

// photos: { id: camí de la imatge }, de data/fotos.json. Sense foto, les inicials.
export const avatarHTML = (r, photos) => (photos[r.id] ? `<img class="av" src="${h(photos[r.id])}" alt="">` : `<div class="av">${h(initials(r.name))}</div>`);

const played = (row) => row.hist.filter((x) => x.result);
const mean = (l) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1).replace('.', ',');
const when = (ev, y) => (ev.date ? fmtRange(ev.start, ev.date, true) : y);
const table = (title, cls, head, body) => `<section><h2>${title}</h2><div class="panel"><table class="ptab ${cls}"><thead>${head}</thead><tbody>${body}</tbody></table></div></section>`;
const score = (r) => `<span class="${parClass(parNum(r.score))}">${h(r.score)}</span>`;

// Una fila per prova, amb les mateixes columnes a "Millors resultats" i als de la temporada. list: { y, ev, result }.
const resultsHTML = (title, list) => table(title, 'results', '<tr><th class="d">DATA</th><th class="t">TORNEIG</th><th class="n">POSICIÓ</th><th class="n">PAR</th><th class="n"><span class="lg">STABLEFORD</span><span class="sm">STB</span></th><th class="n">R2H <span class="lg">POINTS</span></th></tr>'.replace('POSICIÓ', '<span class="lg">POSICIÓ</span><span class="sm">POS</span>'),
  list.map(({ y, ev, result: r }) => `<tr><td class="d">${when(ev, y)}</td><td class="t"><a href="${eventLink(y, ev.i)}">${h(ev.name)}</a><small>${when(ev, y)}</small></td><td class="n"><b>${posLabel(r.rank, r.tied)}</b></td><td class="n">${score(r)}</td><td class="n">${stableford(r.score)}</td><td class="n"><b>${fmtInt(r.points)}</b></td></tr>`).join(''));

// Els millors resultats van pel par; a igual resultat, la millor posició i el més recent.
function bestHTML(p, sets) {
  const all = p.years.flatMap((y) => { const r = rowsOf(sets[y], p.id)[p.cat]; return r ? played(r).map((x) => ({ y, ...x })) : []; });
  all.sort((a, b) => parNum(a.result.score) - parNum(b.result.score) || a.result.rank - b.result.rank || b.y - a.y || b.ev.i - a.ev.i);
  return resultsHTML('Millors resultats', all.slice(0, BEST));
}

function seasonsHTML(p, sets) {
  const list = p.years.slice().reverse().map((y) => ({ y, r: rowsOf(sets[y], p.id)[p.cat] })).filter((x) => x.r)
    .map(({ y, r }) => ({ y, r, pos: posLabel(r.rank, r.tied), top: r.top10 - r.wins - r.seconds - r.thirds, res: played(r).map((x) => x.result) }));
  const sum = (f) => list.reduce((a, x) => a + f(x), 0), every = list.flatMap((x) => x.res);
  const line = (y, pos, pj, w, s, t, top, res, pts) => `<td><b>${y}</b></td><td class="n"><b>${pos}</b></td><td class="n">${pj}</td><td class="n">${w}</td><td class="n">${s}</td><td class="n">${t}</td><td class="n">${top}</td><td class="n res">${mean(res.map((x) => x.rank))}</td><td class="n res">${mean(res.map((x) => stableford(x.score)))}</td><td class="n"><b>${fmtInt(pts)}</b></td>`;
  return table('Per temporades', 'seasons', '<tr><th><span class="lg">TEMPORADA</span><span class="sm">ANY</span></th><th class="n">POS</th><th class="n">PROVES</th><th class="n">1r</th><th class="n">2n</th><th class="n">3r</th><th class="n">4t-10è</th><th class="n res">POS. MITJANA</th><th class="n res">STABLEFORD MITJÀ</th><th class="n">R2H <span class="lg">POINTS</span></th></tr>',
    list.map((x) => `<tr>${line(x.y, x.pos, x.r.pj, x.r.wins, x.r.seconds, x.r.thirds, x.top, x.res, x.r.pts)}</tr>`).join('')
    + `<tr class="total">${line('Total', '–', sum((x) => x.r.pj), sum((x) => x.r.wins), sum((x) => x.r.seconds), sum((x) => x.r.thirds), sum((x) => x.top), every, sum((x) => x.r.pts))}</tr>`);
}

// list: les tres competicions grans, del Quadre d'Honor. Sense quadre (web pública) no surt.
const palmaresHTML = (list) => (list ? `<section><h2>Palmarès</h2><div class="pals">${list.map((c) => `<article class="pal${c.wins ? ' has' : ''}"><header>${c.cup}<h3>${c.title}</h3>${c.sample ? '<span>Exemple</span>' : ''}</header>
    <dl><div><dt>Títols</dt><dd>${c.wins}</dd></div><div><dt>Millor actuació</dt><dd>${c.best ? `<span${/^[A-Z][a-z]/.test(c.best.v) ? ' class="rd"' : ''}>${c.best.v === 'MC' ? '<abbr title="Missed cut: no passa el tall">MC</abbr>' : c.best.v}</span><small>${[c.best.note, c.best.y.join(', ')].filter(Boolean).join(' · ')}</small>` : '<i>–</i>'}</dd></div></dl>${c.rest.length ? `<p>${c.rest.map(h).join(' · ')}</p>` : ''}</article>`).join('')}</div></section>` : '');

export function playerHTML(p, sets, photos, palmares) {
  const r = p.row, held = p.table.events.filter((e) => e.played).length;
  const stats = r && [['Posició', posLabel(r.rank, r.tied)], ['R2H points', fmtInt(r.pts)], ['Proves', `${r.pj}<small> de ${held}</small>`], ['Victòries', r.wins], ['Podis', r.wins + r.seconds + r.thirds], ['Top 10', r.top10]];
  // De dalt a baix: tornar enrere (clar), jugador (blau) i què es mira (temporada i classificació, clar).
  return `<div class="crumb"><div class="wrap"><a class="pback" data-back="taula" href="#race">← Classificació</a></div></div>
  <div class="top ptop"><div class="wrap">
      <div class="pid">${avatarHTML(p.who, photos)}<div><h1>${fullNameHTML(p.who)}</h1><p>Handicap ${fmtHcp(p.who.hcp)}</p></div></div>
  </div></div>
  <div class="wrap pwrap">
    <div class="pctl"><label class="pyear"><span>Temporada</span><select id="plYear">${p.allYears.map((y) => `<option${y === p.year ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
    ${p.cats.length > 1 ? `<div class="seg pcat" role="group" aria-label="Classificació">${p.cats.map((c) => `<button type="button" data-pcat="${c}" aria-pressed="${c === p.cat}">${LABEL[c].replace(' indistint', '<span class="sg-x"> indistint</span>')}</button>`).join('')}</div>` : ''}</div>
    ${r ? `<dl class="pstats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : `<p class="pnone">Encara no té resultats del ${p.year}.</p>`}
    ${palmaresHTML(palmares)}
    ${bestHTML(p, sets)}
    ${seasonsHTML(p, sets)}
    ${r ? resultsHTML(`Resultats ${p.year}`, played(r).map((x) => ({ y: p.year, ...x })).sort((a, b) => b.ev.i - a.ev.i)) : ''}
  </div>`;
}
