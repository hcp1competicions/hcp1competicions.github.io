// Taula de resultats d'una prova, per a la pestanya Resultats de la pàgina del torneig.
import { h, fullNameHTML, shortName, fmtHcp, fmtInt, parClass, parNum, stableford } from '../core/util.js?v=3342f50b';
import { posLabel } from '../core/points.js?v=3342f50b';
import { playerLink } from './player.js?v=3342f50b';

export const eventLink = (year, i, tab) => `#prova-${year}-${i + 1}${tab ? `-${tab}` : ''}`;

const segHTML = ({ cats, cat }) => `<div class="seg" role="group" aria-label="Classificació">${cats.map((c) => `<button type="button" data-evcat="${c.id}" aria-pressed="${c.id === cat}">${c.label}</button>`).join('')}</div>`;
const tableHTML = ({ res }) => `<table class="rank evp"><thead><tr><th class="pos">Pos</th><th class="player">Jugador</th><th class="n hc">HCP</th><th class="n pr">Par</th><th class="n sb"><span class="lg">Stableford</span><span class="sm">Stb</span></th><th class="n r2">R2H <span class="lg">points</span></th></tr></thead>
    <tbody>${res.map((r, k) => `<tr${k % 2 ? ' class="alt"' : ''}><td class="pos">${posLabel(r.rank, r.tied)}</td><td class="player"><a class="pl" href="${playerLink(r.p.id)}">${fullNameHTML({ ...r.p, name: shortName(r.p.name) })}</a></td>
      <td class="n hc">${fmtHcp(r.h)}</td><td class="n pr ${parClass(parNum(r.score))}">${h(r.score)}</td><td class="n sb">${stableford(r.score)}</td><td class="n r2">${fmtInt(r.points)}</td></tr>`).join('')}</tbody></table>`;

// x: { cats, cat, res }. cats: categories amb resultats en aquesta prova; res: files ordenades { p, rank, tied, score, points, h }.
export const resultsHTML = (x) => `<div class="ti-seg">${segHTML(x)}</div>${tableHTML(x)}`;
