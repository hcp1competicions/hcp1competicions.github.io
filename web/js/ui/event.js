// Resultats d'una prova: a pàgina sencera (#prova-<any>-<número>) i en finestra emergent, amb la mateixa taula.
import { h, fullNameHTML, shortName, fmtHcp, fmtInt, fmtWeekend, parClass, parNum, stableford } from '../core/util.js?v=e313d493';
import { posLabel } from '../core/points.js?v=e313d493';
import { playerLink } from './player.js?v=e313d493';

export const eventLink = (year, i) => `#prova-${year}-${i + 1}`;

const segHTML = ({ cats, cat }) => `<div class="seg" role="group" aria-label="Classificació">${cats.map((c) => `<button type="button" data-evcat="${c.id}" aria-pressed="${c.id === cat}">${c.label}</button>`).join('')}</div>`;
const infoHTML = ({ ev, cat, res }) => `${ev.i + 1}<sup>a</sup> prova${ev.date ? ` · ${fmtWeekend(ev.start, ev.date)} de ${ev.date.slice(0, 4)}` : ''} · ${res.length} ${{ femenina: 'jugadores', handicap: 'participants' }[cat] || 'jugadors'}`;
const tableHTML = ({ res }) => `<table class="rank evp"><thead><tr><th class="pos">POS</th><th class="player">JUGADOR</th><th class="n hc">HCP</th><th class="n pr">PAR</th><th class="n sb"><span class="lg">STABLEFORD</span><span class="sm">STB</span></th><th class="n r2">R2H <span class="lg">POINTS</span></th></tr></thead>
    <tbody>${res.map((r, k) => `<tr${k % 2 ? ' class="alt"' : ''}><td class="pos">${posLabel(r.rank, r.tied)}</td><td class="player"><a class="pl" data-close href="${playerLink(r.p.id)}">${fullNameHTML({ ...r.p, name: shortName(r.p.name) })}</a></td>
      <td class="n hc">${fmtHcp(r.h)}</td><td class="n pr ${parClass(parNum(r.score))}">${h(r.score)}</td><td class="n sb">${stableford(r.score)}</td><td class="n r2">${fmtInt(r.points)}</td></tr>`).join('')}</tbody></table>`;

// x: { year, ev, cats, cat, res }. cats: categories amb resultats en aquesta prova; res: files ordenades { p, rank, tied, score, points, h }.
export const eventHTML = (x) => `<div class="crumb"><div class="wrap"><a class="pback" data-back="proves" href="#race">← Calendari ${x.year}</a></div></div>
  <div class="top"><div class="wrap">
    <div class="sec-head"><h1>${h(x.ev.name)}</h1><p>${infoHTML(x)}</p></div>
  </div></div>
  <div class="wrap"><div class="panel race-panel ev-panel"><div class="panel-h">${segHTML(x)}</div>${tableHTML(x)}</div></div>`;

export const eventModalHTML = (x) => `<div class="mpad ev-modal"><h2 id="modalTitle" class="mtitle">${h(x.ev.name)}</h2><p>${infoHTML(x)}</p>${segHTML(x)}<div class="panel ev-panel">${tableHTML(x)}</div></div>`;
