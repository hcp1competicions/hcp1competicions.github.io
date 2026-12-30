// Classificació de fase lliga i quadre final del Match Play.

// Dates del 2027. k: jornada o ronda del quadre; curt: per a les capçaleres.
export const MP_SIGN = { from: '2027-01-04', to: '2027-01-21' };
export const MP_DATES = [
  { t: 'Inscripcions', d: 'Del 4 al 21 de gener' },
  { t: 'Sorteig', d: 'Divendres 22 de gener a la tarda, a la casa club' },
  { t: 'Jornada 1', k: 1, d: 'Del 25 de gener al 14 de febrer', curt: '25 gen – 14 feb' },
  { t: 'Jornada 2', k: 2, d: 'Del 15 de febrer al 7 de març', curt: '15 feb – 7 març' },
  { t: 'Jornada 3', k: 3, d: 'Del 8 al 28 de març', curt: '8 – 28 març' },
  { t: 'Play-in', k: 'Play-in', d: 'Del 29 de març a l\'11 d\'abril', curt: '29 març – 11 abr' },
  { t: 'Camp punxat', d: 'Del 12 al 25 d\'abril, sense partits' },
  { t: 'Vuitens de final', k: 'Vuitens', d: 'Del 26 d\'abril al 16 de maig (Absoluta i Segona)', curt: '26 abr – 16 maig' },
  { t: 'Quarts de final', k: 'Quarts', d: 'Del 17 de maig al 6 de juny', curt: '17 maig – 6 juny' },
  { t: 'Semifinals i finals', d: 'Un cap de setmana de juny, per confirmar' },
];
export const mpWhen = (k) => MP_DATES.find((x) => x.k === k)?.curt || '';
export const mpDatesHTML = () => `<table class="prizes mpd"><thead><tr><th>Fase</th><th>Dates</th></tr></thead><tbody>${MP_DATES.map((x) => `<tr><td>${x.t}</td><td>${x.d}</td></tr>`).join('')}</tbody></table>`;

export const SCORES = ['1 UP', '2 UP', '2&1', '3&2', '4&3', '5&4', '6&5', '7&6', '8&7', '9&8', '10&8', 'W.O.'];
export const KO_SCORES = ['1 UP', '2&1', '3&2', '4&3', '5&4', '6&5', '7&6', '8&7', '9&8', '10&8', '19è forat', '20è forat', '21è forat', '22è forat', 'W.O.'];

export function margin(score) {
  if (!score || score === 'AS') return 0;
  const up = score.match(/^(\d+) UP$/);
  if (up) return +up[1];
  const and = score.match(/^(\d+)&/);
  if (and) return +and[1];
  return 1; // forats extra i W.O.: 1 up
}

// result: {winner:'a'|'b'|'as', score}
export function standings(players, matches, results) {
  const map = new Map(players.map((p) => [p.id, { id: p.id, pts: 0, pj: 0, pg: 0, pe: 0, pp: 0, upsFor: 0, upsAgainst: 0 }]));
  for (const m of matches) {
    const r = results[m.id];
    if (!r) continue;
    const a = map.get(m.a), b = map.get(m.b);
    a.pj++; b.pj++;
    if (r.winner === 'as') { a.pe++; b.pe++; a.pts++; b.pts++; continue; }
    const w = r.winner === 'a' ? a : b, l = r.winner === 'a' ? b : a, mg = margin(r.score);
    w.pg++; l.pp++; w.pts += 3; w.upsFor += mg; l.upsAgainst += mg;
  }
  const name = new Map(players.map((p) => [p.id, p.name])), hcp = new Map(players.map((p) => [p.id, p.hcp]));
  const rows = [...map.values()].map((r) => ({ ...r, dif: r.upsFor - r.upsAgainst }));
  rows.sort((x, y) => y.pts - x.pts || y.dif - x.dif || y.upsFor - x.upsFor || y.pg - x.pg || hcp.get(y.id) - hcp.get(x.id) || name.get(x.id).localeCompare(name.get(y.id), 'ca'));
  rows.forEach((r, i) => (r.pos = i + 1));
  return rows;
}

// Format del quadre segons la mida de la categoria.
export function bracketFormat(count) {
  return count === 36
    ? { direct: 8, playin: [9, 24], firstRound: 'Vuitens', rounds: ['Play-in', 'Vuitens', 'Quarts', 'Semifinals', 'Final'] }
    : { direct: 4, playin: [5, 12], firstRound: 'Quarts', rounds: ['Play-in', 'Quarts', 'Semifinals', 'Final'] };
}

// Ordre clàssic de caps de sèrie perquè 1 i 2 només es puguin trobar a la final.
function seedOrder(n) {
  let order = [1];
  while (order.length < n) { const m = order.length * 2 + 1; order = order.flatMap((s) => [s, m - s]); }
  return order;
}

// Retorna les rondes: cada partit {id, a, b, from:[ids]} amb a/b = {seed} o {from}.
export function buildBracket(count) {
  const f = bracketFormat(count);
  const d = f.direct, [p0, p1] = f.playin;
  const rounds = [];
  // Play-in: 9v24, 10v23… 16v17 (o 5v12… 8v9). El cap de sèrie 1 juga contra el guanyador
  // del play-in més feble (16v17) i el cap de sèrie 8 contra el de 9v24.
  const order = seedOrder(d); // p. ex. [1,8,4,5,2,7,3,6]
  const playin = order.map((s, k) => { const t = d + 1 - s; return { id: `pi${k}`, a: { seed: d + t }, b: { seed: p1 + 1 - t } }; });
  const first = order.map((s, k) => ({ id: `r1-${k}`, a: { seed: s }, b: { from: `pi${k}` } }));
  rounds.push(playin, first);
  let prev = first, r = 2;
  while (prev.length > 1) {
    const next = [];
    for (let k = 0; k < prev.length; k += 2) next.push({ id: `r${r}-${k / 2}`, a: { from: prev[k].id }, b: { from: prev[k + 1].id } });
    rounds.push(next); prev = next; r++;
  }
  // Tercer lloc: els dos perdedors de les semifinals.
  const semis = rounds[rounds.length - 2];
  return { format: f, rounds, third: { id: 'm3', a: { loser: semis[0].id }, b: { loser: semis[1].id } } };
}
