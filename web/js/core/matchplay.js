// Classificació de fase lliga i quadre final del Match Play.

export const SCORES = ['1 UP', '2 UP', '2&1', '3&2', '4&3', '5&4', '6&5', '7&6', '8&7', '9&8', '10&8'];
export const KO_SCORES = ['1 UP', '2&1', '3&2', '4&3', '5&4', '6&5', '7&6', '8&7', '9&8', '10&8', '19è forat', '20è forat', '21è forat', '22è forat'];

export function margin(score) {
  if (!score || score === 'AS') return 0;
  const up = score.match(/^(\d+) UP$/);
  if (up) return +up[1];
  const and = score.match(/^(\d+)&/);
  if (and) return +and[1];
  return 1; // forats extra: 1 up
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
  const name = new Map(players.map((p) => [p.id, p.name]));
  const rows = [...map.values()].map((r) => ({ ...r, dif: r.upsFor - r.upsAgainst }));
  rows.sort((x, y) => y.pts - x.pts || y.dif - x.dif || y.upsFor - x.upsFor || y.pg - x.pg || name.get(x.id).localeCompare(name.get(y.id), 'ca'));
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
  return { format: f, rounds };
}
