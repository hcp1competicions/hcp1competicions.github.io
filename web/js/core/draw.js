// Sorteig Match Play: 3 bombos de mida parella n. Cada jugador juga contra un rival
// de cada bombo (inclòs el seu) i cada jugador juga exactament un partit per jornada.
//
// Per què aquesta estructura: si es sortegen els creuaments a l'atzar, els partits entre
// bombos poden formar cadenes A→B→C→A de longitud senar, que no caben en dues jornades.
// Partint cada bombo en dues meitats (A/B) i creuant-les en un patró fix, les tres
// jornades sempre són compatibles. L'atzar decideix qui va a cada meitat i qui juga amb qui.
//   J1: partits dins de cada bombo.
//   J2: P1A–P2A · P2B–P3A · P3B–P1B
//   J3: P1A–P3A · P1B–P2B · P2A–P3B

import { rng, shuffle } from './util.js?v=fb84331c';

export function makeDraw(pots, seed) {
  if (pots.length !== 3) throw new Error('Calen 3 bombos');
  const n = pots[0].length;
  if (pots.some((p) => p.length !== n) || n % 2) throw new Error('Els bombos han de tenir la mateixa mida i ser parells');
  const rand = rng('draw:' + seed);
  const mixed = pots.map((p) => shuffle(p, rand));
  const half = n / 2;
  const A = mixed.map((p) => p.slice(0, half)), B = mixed.map((p) => p.slice(half));
  const games = [];
  const pair = (xs, ys, round) => { const a = shuffle(xs, rand), b = shuffle(ys, rand); a.forEach((x, i) => games.push({ round, a: x, b: b[i] })); };
  mixed.forEach((p) => { const x = shuffle(p, rand); for (let i = 0; i < n; i += 2) games.push({ round: 1, a: x[i], b: x[i + 1] }); });
  pair(A[0], A[1], 2); pair(B[1], A[2], 2); pair(B[2], B[0], 2);
  pair(A[0], A[2], 3); pair(B[0], B[1], 3); pair(A[1], B[2], 3);
  const ordered = [1, 2, 3].flatMap((r) => shuffle(games.filter((g) => g.round === r), rand))
    .map((g, i) => ({ ...g, id: `m${g.round}-${i}` }));
  return { seed: String(seed), matches: ordered };
}

// Comprovació independent de totes les regles del sorteig.
export function validateDraw(pots, matches) {
  const potOf = new Map();
  pots.forEach((p, i) => p.forEach((id) => potOf.set(id, i)));
  const all = pots.flat();
  const issues = [];
  const seen = new Set();
  const rivals = new Map(all.map((id) => [id, []]));
  const perRound = [new Map(), new Map(), new Map()];
  for (const m of matches) {
    if (m.a === m.b) issues.push(`${m.a} juga contra si mateix`);
    const key = [m.a, m.b].sort().join('|');
    if (seen.has(key)) issues.push(`Partit duplicat ${key}`);
    seen.add(key);
    rivals.get(m.a)?.push(m.b); rivals.get(m.b)?.push(m.a);
    for (const id of [m.a, m.b]) { const r = perRound[m.round - 1]; r.set(id, (r.get(id) || 0) + 1); }
  }
  for (const id of all) {
    const rv = rivals.get(id);
    if (rv.length !== 3) issues.push(`${id} té ${rv.length} rivals`);
    if (new Set(rv).size !== rv.length) issues.push(`${id} repeteix rival`);
    const pts = rv.map((r) => potOf.get(r)).sort().join('');
    if (pts !== '012') issues.push(`${id} no té un rival de cada bombo`);
    perRound.forEach((r, i) => { if (r.get(id) !== 1) issues.push(`${id} juga ${r.get(id) || 0} partits a la jornada ${i + 1}`); });
  }
  return {
    ok: issues.length === 0,
    issues,
    checks: [
      ['Rivalitats recíproques', true],
      ['Cap partit duplicat', !issues.some((s) => s.includes('duplicat'))],
      ['Ningú contra si mateix', !issues.some((s) => s.includes('si mateix'))],
      ['3 rivals diferents, un de cada bombo', !issues.some((s) => s.includes('rival'))],
      ['Un partit per jugador i jornada', !issues.some((s) => s.includes('jornada'))],
    ],
  };
}
