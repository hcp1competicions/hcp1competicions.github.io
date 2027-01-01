// Reglament de la Race 2027. El mateix text surt a la web i al PDF del club.
import { SCALE, SCALE_FEM } from '../core/points.js?v=75052642';
import { PRIZES } from '../core/winners.js?v=75052642';
import { mpDatesHTML } from '../core/matchplay.js?v=75052642';

const COMMITTEE = ['Imma Canal Figueras', 'Tere Canal Figueras', 'Lourdes de Olid Guillén', 'Sergi Andrés Canal', 'Josep Pérez Saldaña'];

export const RULES = [
  { t: 'Objecte', p: ['La Race to HCP1 és l\'ordre de mèrit anual de l\'Escola de Golf HCP1 Pitch & Putt. Té per objecte distingir els millors jugadors i jugadores de la temporada i fomentar la participació i la regularitat als tornejos del club.', 'Els guanyadors de les classificacions scratch masculina i scratch femenina reben el títol de Millor Jugador i Millor Jugadora de l\'Any.'] },
  { t: 'Proves puntuables', p: ['Són puntuables els tornejos individuals de cap de setmana inclosos al calendari oficial de la temporada 2027, disputats a 18 forats en modalitat stableford.', 'Perquè una classificació atorgui punts, cal un mínim de participants a la prova:'], l: ['<b>Scratch masculí:</b> 15 jugadors.', '<b>Scratch femení:</b> 3 jugadores.', '<b>HCP indistint:</b> 15 participants, comptant homes i dones.'], end: 'El calendari i les possibles modificacions es publiquen a la web de la Race i al tauler d\'anuncis del club.' },
  { t: 'Participació', p: ['No cal cap inscripció específica a la Race. Tots els jugadors i jugadores que disputin una prova puntuable i constin a la seva classificació oficial sumen automàticament els punts que els corresponguin.'] },
  { t: 'Classificacions', p: ['La Race consta de tres classificacions independents:'], l: ['<b>Scratch masculí:</b> segons el resultat brut.', '<b>Scratch femení:</b> segons el resultat brut.', '<b>HCP indistint:</b> segons el resultat net, homes i dones conjuntament.'] },
  { t: 'Puntuació', p: ['A cada prova s\'atorguen punts segons la posició final. Les classificacions scratch masculina i HCP indistint apliquen la taula general, i la scratch femenina, la seva pròpia taula. Totes dues consten a l\'annex.', '<b>Empats en una prova.</b> Els jugadors empatats reben la mitjana dels punts de les posicions que ocupen. Per exemple, dos jugadors empatats en segona posició reben la mitjana dels punts del 2n i del 3r: (250 + 220) / 2 = 235 punts cadascun.', '<b>Arrodoniment.</b> Els punts s\'arrodoneixen a l\'enter més proper; a partir de 0,5, a l\'enter superior.'] },
  { t: 'Classificació general', p: ['La classificació general s\'obté sumant els punts de totes les proves disputades, sense descartar cap resultat. Durant la temporada, els jugadors amb els mateixos punts comparteixen posició.'] },
  { t: 'Desempat final', p: ['Si en acabar la temporada hi ha un empat a punts, es resol amb els criteris següents, per aquest ordre:'], n: ['Més proves puntuables disputades.', 'HCP amb què cada jugador ha disputat la seva última prova: a les classificacions scratch, el més alt; a la de HCP, el més baix.', 'Més victòries i, successivament, més segons i més tercers llocs.'] },
  { t: 'Resultats i reclamacions', p: ['Són vàlids els resultats de la classificació oficial publicada per la federació. Si se\'n rectifica algun dins del termini de reclamació, els punts es tornen a calcular.', 'Les reclamacions s\'han de presentar al Comitè de Competició abans que comenci la prova puntuable següent. Passat aquest termini, els resultats de la prova són definitius.', 'Els resultats de l\'última prova de la temporada es poden reclamar fins que comenci la primera prova de la temporada següent.'] },
  { t: 'Premis', html: () => prizesHTML(), p: ['Tenen premi els cinc primers classificats de l\'scratch masculí, les tres primeres de l\'scratch femení i els cinc primers de l\'HCP indistint. Els premis estan pendents de confirmar i es publicaran en aquest mateix reglament.'], end: 'Els premis es lliuren a la primera prova de la temporada següent.' },
  { t: 'Premis no acumulatius', p: ['Cada jugador o jugadora pot rebre un únic premi, el de més valor dels que li corresponguin. El premi que quedi vacant passa al següent classificat.', 'Si els dos premis tenen el mateix valor, s\'atorga el de la classificació scratch.'] },
  { t: 'Comitè de Competició', p: ['El Comitè de Competició vetlla pel compliment d\'aquest reglament i en resol les incidències, les reclamacions i les situacions no previstes. Les seves decisions són definitives. El formen:'], l: COMMITTEE },
  { t: 'Acceptació', p: ['La participació en una prova puntuable implica l\'acceptació íntegra d\'aquest reglament.'] },
];

function prizesHTML() {
  const rows = PRIZES.scratch.map((x, i) => `<tr><td>${i + 1}º</td><td>${x.label}</td><td>${PRIZES.femenina[i]?.label || '–'}</td><td>${PRIZES.handicap[i].label}</td></tr>`).join('');
  return `<table class="prizes"><thead><tr><th></th><th>Scratch masculí</th><th>Scratch femení</th><th>HCP indistint</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// Les dues taules: cinc columnes, i tres al mòbil en vertical (n i m són les files per columna).
export function pointsHTML() {
  const table = (title, S, n, m) => `<h4>${title}</h4><ol class="ptg" style="--n:${n};--m:${m}">${S.map((v, i) => `<li><span>${i + 1}º</span><b>${v}</b></li>`).join('')}</ol>`;
  return `<div class="ptsall">${table('Taula general: scratch masculí i HCP', SCALE, 20, 35)}${table('Taula del scratch femení', SCALE_FEM, 8, 15)}<p>A partir del ${SCALE.length + 1}è a la taula general i del ${SCALE_FEM.length + 1}è al femení, 0 punts.</p></div>`;
}

const listHTML = (rules) => `<ol class="rules">${rules.map((r) => `<li><h3>${r.t}</h3>${r.p.map((x) => `<p>${x}</p>`).join('')}${r.l ? `<ul>${r.l.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}${r.n ? `<ol class="rn">${r.n.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}${r.html ? r.html() : ''}${r.end ? `<p>${r.end}</p>` : ''}</li>`).join('')}</ol>`;
export const rulesHTML = () => `${listHTML(RULES)}<h3 class="annex">Annex. Taules de punts</h3>${pointsHTML()}`;

/* ------------------------- MATCH PLAY ------------------------- */
// Premis en vals de la botiga: 1r, 2n, 3r, 4t i cadascun dels quatre eliminats a quarts.
const MP_PRIZES = { Absoluta: [200, 125, 75, 50, 25], Segona: [200, 125, 75, 50, 25], Tercera: [150, 90, 50, 30], Femenina: [150, 90, 50, 30] };

const MP_RULES = [
  { t: 'Objecte', p: ['El Match Play és el primer Major de la temporada de l\'Escola de Golf HCP1 Pitch & Putt, i nomena el Campió i la Campiona Match Play del club: els guanyadors de les categories Absoluta i Femenina.', 'La participació és voluntària.'] },
  { t: 'Categories', p: ['El torneig es juga en quatre categories:'], l: ['<b>Absoluta:</b> 36 jugadors, amb HCP plus fins a 0,4.', '<b>Segona:</b> 36 jugadors, amb HCP de 0,5 a 6,4.', '<b>Tercera:</b> 18 jugadors, amb HCP de 6,5 a 21,0.', '<b>Femenina:</b> 18 jugadores, sense límit d\'HCP.'] },
  { t: 'Inscripció', p: ['El torneig és obert. Les inscripcions es fan del 4 al 21 de gener, pel telèfon o el WhatsApp del club, i les places s\'adjudiquen per ordre d\'inscripció. Quan una categoria s\'omple, els següents passen a la llista d\'espera. No hi ha places reservades ni caps de sèrie de l\'any anterior.', 'Cada persona es pot inscriure en una sola categoria. L\'Absoluta, la Segona i la Tercera són masculines.', '<b>Canvis d\'HCP.</b> La categoria és la que correspon a l\'HCP del dia de la inscripció, i es manté encara que després l\'HCP pugi o baixi. Per ordenar els bombos compta l\'HCP del dia del sorteig.'] },
  { t: 'Bombos i sorteig', p: ['Els inscrits de cada categoria s\'ordenen per HCP i es reparteixen en tres bombos iguals: els millors HCP al bombo 1, els següents al bombo 2 i la resta al bombo 3. Els bombos són de 12 jugadors a l\'Absoluta i a la Segona, i de 6 a la Tercera i a la Femenina.', 'El sorteig es fa en directe a la casa club i assigna a cada participant tres rivals, un de cada bombo.'] },
  { t: 'Fase lliga', p: ['Cada participant juga tres partits, un per jornada. Tots els resultats de la categoria sumen en una única classificació:'], l: ['<b>Victòria:</b> 3 punts.', '<b>Empat:</b> 1 punt.', '<b>Derrota:</b> 0 punts.'], end: 'Els empats a punts es resolen, per aquest ordre, per diferència d\'ups, ups a favor, nombre de victòries i, si encara persisteix, passa davant qui té l\'HCP més alt.' },
  { t: 'Quadre final', p: ['La classificació de la fase lliga decideix l\'accés al quadre d\'eliminatòries:'], l: ['<b>Absoluta i Segona:</b> de l\'1r al 8è passen directes a vuitens de final; del 9è al 24è juguen el play-in; a partir del 25è queden eliminats.', '<b>Tercera i Femenina:</b> de l\'1r al 4t passen directes a quarts de final; del 5è al 12è juguen el play-in; a partir del 13è queden eliminats.'], end: 'Els encreuaments segueixen l\'ordre de la classificació, de manera que els dos primers només es poden trobar a la final. Els perdedors de les semifinals juguen pel tercer lloc.' },
  { t: 'Sistema de joc', p: ['Tots els partits es juguen a 18 forats match play, en modalitat scratch: l\'HCP només serveix per a la categoria, els bombos i els desempats.', 'El partit s\'acaba quan un jugador té més forats d\'avantatge que forats queden per jugar. El primer número del resultat són els ups que compten a la classificació: un 3&2 val 3 ups i un 1 UP en val 1.', 'A la fase lliga, un partit igualat al forat 18 acaba en empat. Al quadre final es continua a mort sobtada, començant de nou pel forat 1 i seguint pels forats successius, fins que un dels dos guanyi un forat.', 'El guanyador, o qualsevol dels dos si hi ha empat, comunica el resultat al club el mateix dia.'] },
  { t: 'Dates', p: ['Cada jornada i cada ronda s\'ha de jugar dins del seu termini:'], html: () => mpDatesHTML(), end: 'La Tercera i la Femenina passen del play-in als quarts de final. Les semifinals i les finals de totes les categories es juguen el mateix cap de setmana.' },
  { t: 'Partits no jugats i baixes', p: ['Els dos jugadors s\'han de posar d\'acord per jugar el partit dins del termini.'], l: ['<b>Si un jugador no es presenta o no juga,</b> el rival guanya per W.O. A la classificació compta com una victòria per 1 up.', '<b>Baixes:</b> si el jugador encara no ha jugat cap partit, un altre ocupa el seu lloc, sense repetir el sorteig. Un cop ha jugat el primer partit, ha d\'acabar el torneig.'], end: 'Qualsevol altre cas el decideix el Comitè de Competició.' },
  { t: 'Trofeus i premis', html: () => mpPrizesHTML(), p: ['Els tres primers de cada categoria reben medalla d\'or, de plata i de bronze. Els premis són vals per a la botiga d\'HCP1:'], end: 'El premi de quarts de final és per a cadascun dels quatre jugadors eliminats en aquesta ronda. Els premis es lliuren el mateix dia de la final.' },
  { t: 'Preu', p: ['No hi ha quota d\'inscripció. Cada jugador o jugadora paga només el green fee de cada partit:'], html: () => '<table class="prizes"><thead><tr><th></th><th>Abonats</th><th>No abonats</th></tr></thead><tbody><tr><td>Preu per partit</td><td>6 €</td><td>12 €</td></tr><tr><td>Dissabte o diumenge al matí</td><td>9 €</td><td>15 €</td></tr></tbody></table>' },
  { t: 'Comitè de Competició', p: ['El Comitè de Competició resol qualsevol incidència i les situacions no previstes en aquest reglament, i es reserva el dret d\'interpretació i la decisió final. El formen:'], l: COMMITTEE },
  { t: 'Acceptació', p: ['La participació en el torneig implica l\'acceptació íntegra d\'aquest reglament.'] },
];

function mpPrizesHTML() {
  const cats = Object.keys(MP_PRIZES);
  return `<table class="prizes mpz"><thead><tr><th></th>${cats.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${['1º', '2º', '3º', '4º', 'Quarts'].map((l, i) => `<tr><td>${l}</td>${cats.map((c) => `<td>${MP_PRIZES[c][i] ? `${MP_PRIZES[c][i]} €` : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
export const mpRulesHTML = () => listHTML(MP_RULES);
