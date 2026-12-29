// Reglament de la Race 2027. El mateix text surt a la web i al PDF del club.
import { SCALE, SCALE_FEM } from '../core/points.js?v=c5f255cd';
import { PRIZES } from '../core/winners.js?v=c5f255cd';

const COMMITTEE = ['Imma Canal Figueras', 'Tere Canal Figueras', 'Lourdes de Olid Guillén', 'Sergi Andrés Canal'];

export const RULES = [
  { t: 'Objecte', p: ['La Race to Handicap 1 és l\'ordre de mèrit anual de l\'Escola de Golf HCP 1 Pitch & Putt. Té per objecte distingir els millors jugadors i jugadores de la temporada i fomentar la participació i la regularitat als tornejos del club.', 'Els guanyadors de les classificacions scratch masculina i scratch femenina reben el títol de Millor Jugador i Millor Jugadora de l\'Any.'] },
  { t: 'Proves puntuables', p: ['Són puntuables els tornejos individuals de cap de setmana inclosos al calendari oficial de la temporada 2027, disputats a 18 forats en modalitat stableford.', 'Perquè una classificació atorgui punts, cal un mínim de participants a la prova:'], l: ['<b>Scratch masculí:</b> 15 jugadors.', '<b>Scratch femení:</b> 3 jugadores.', '<b>Handicap indistint:</b> 15 participants, comptant homes i dones.'], end: 'El calendari i les possibles modificacions es publiquen a la web de la Race i al tauler d\'anuncis del club.' },
  { t: 'Participació', p: ['No cal cap inscripció específica a la Race. Tots els jugadors i jugadores que disputin una prova puntuable i constin a la seva classificació oficial sumen automàticament els punts que els corresponguin.'] },
  { t: 'Classificacions', p: ['La Race consta de tres classificacions independents:'], l: ['<b>Scratch masculí:</b> segons el resultat brut.', '<b>Scratch femení:</b> segons el resultat brut.', '<b>Handicap indistint:</b> segons el resultat net, homes i dones conjuntament.'] },
  { t: 'Puntuació', p: ['A cada prova s\'atorguen punts segons la posició final. Les classificacions scratch masculina i handicap indistint apliquen la taula general, i la scratch femenina, la seva pròpia taula. Totes dues consten a l\'annex.', '<b>Empats en una prova.</b> Els jugadors empatats reben la mitjana dels punts de les posicions que ocupen. Per exemple, dos jugadors empatats en segona posició reben la mitjana dels punts del 2n i del 3r: (250 + 220) / 2 = 235 punts cadascun.', '<b>Arrodoniment.</b> Els punts s\'arrodoneixen a l\'enter més proper; a partir de 0,5, a l\'enter superior.'] },
  { t: 'Classificació general', p: ['La classificació general s\'obté sumant els punts de totes les proves disputades, sense descartar cap resultat. Durant la temporada, els jugadors amb els mateixos punts comparteixen posició.'] },
  { t: 'Desempat final', p: ['Si en acabar la temporada hi ha un empat a punts, es resol amb els criteris següents, per aquest ordre:'], n: ['Més proves puntuables disputades.', 'Handicap amb què cada jugador ha disputat la seva última prova: a les classificacions scratch, el més alt; a la de handicap, el més baix.', 'Més victòries i, successivament, més segons i més tercers llocs.'] },
  { t: 'Resultats i reclamacions', p: ['Són vàlids els resultats de la classificació oficial publicada per la federació. Si se\'n rectifica algun dins del termini de reclamació, els punts es tornen a calcular.', 'Les reclamacions s\'han de presentar al Comitè de Competició abans que comenci la prova puntuable següent. Passat aquest termini, els resultats de la prova són definitius.', 'Els resultats de l\'última prova de la temporada es poden reclamar fins que comenci la primera prova de la temporada següent.'] },
  { t: 'Premis', html: () => prizesHTML(), p: ['Els premis consisteixen en abonaments de l\'Escola de Golf HCP 1 Pitch & Putt:'], end: 'Els premis es lliuren a la primera prova de la temporada següent.' },
  { t: 'Premis no acumulatius', p: ['Cada jugador o jugadora pot rebre un únic premi, el de més valor dels que li corresponguin. El premi que quedi vacant passa al següent classificat.', 'Si els dos premis tenen el mateix valor, s\'atorga el de la classificació scratch.'] },
  { t: 'Comitè de Competició', p: ['El Comitè de Competició vetlla pel compliment d\'aquest reglament i en resol les incidències, les reclamacions i les situacions no previstes. Les seves decisions són definitives. El formen:'], l: COMMITTEE },
  { t: 'Acceptació', p: ['La participació en una prova puntuable implica l\'acceptació íntegra d\'aquest reglament.'] },
];

function prizesHTML() {
  const rows = PRIZES.scratch.map((x, i) => `<tr><td>${i + 1}º</td><td>${x.label}</td><td>${PRIZES.femenina[i]?.label || '–'}</td><td>${PRIZES.handicap[i].label}</td></tr>`).join('');
  return `<table class="prizes"><thead><tr><th></th><th>Scratch masculí</th><th>Scratch femení</th><th>Handicap indistint</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// Les dues taules, en columnes de 20 posicions.
export function pointsHTML() {
  const table = (title, S, n = 20) => `<h4>${title}</h4><div class="ptcols">${Array.from({ length: Math.ceil(S.length / n) }, (_, c) => `<table class="pts">${S.slice(c * n, c * n + n).map((v, i) => `<tr><td>${c * n + i + 1}º</td><td>${v}</td></tr>`).join('')}</table>`).join('')}</div>`;
  return `<div class="ptsall">${table('Taula general: scratch masculí i handicap', SCALE)}${table('Taula del scratch femení', SCALE_FEM, 8)}<p>A partir del ${SCALE.length + 1}è a la taula general i del ${SCALE_FEM.length + 1}è al femení, 0 punts.</p></div>`;
}

export const rulesHTML = () => `<ol class="rules">${RULES.map((r) => `<li><h3>${r.t}</h3>${r.p.map((x) => `<p>${x}</p>`).join('')}${r.l ? `<ul>${r.l.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}${r.n ? `<ol class="rn">${r.n.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}${r.html ? r.html() : ''}${r.end ? `<p>${r.end}</p>` : ''}</li>`).join('')}</ol><h3 class="annex">Annex. Taules de punts</h3>${pointsHTML()}`;
