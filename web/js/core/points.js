// Race to Handicap 1 — escala de punts per posició i repartiment d'empats.

export const SCALE = [300,250,220,200,180,160,150,140,130,120,110,100,95,90,85,80,75,70,67,64,61,58,55,52,50,48,46,44,42,40,39,38,37,36,35,34,33,32,31,30,29,28,27,26,25,24,23,22,21,20,19,19,18,18,17,17,16,16,15,15,14,14,13,13,12,12,11,11,10,10,9,9,8,8,7,7,6,6,5,5,4,4,4,4,4,3,3,3,3,3,2,2,2,2,2,1,1,1,1, 1];

// Taula del femení (40 posicions). El handicap fa servir la general.
export const SCALE_FEM = [150,120,100,80,70,60,50,45,40,35,32,29,26,23,20,18,16,14,12,10,9,8,7,6,5,5,4,4,3,3,2,2,2,2,2,1,1,1,1,1];

export const pointsAt = (pos) => (pos >= 1 && pos <= SCALE.length ? SCALE[pos - 1] : 0);

// Empat entre k jugadors a la posició p: mitjana dels punts de p..p+k-1, arrodonida (0,5 cap amunt).
export function tiedPoints(pos, count) {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += pointsAt(pos + i);
  return Math.round(sum / count);
}

// entries: [{id, score}] amb score més baix = millor. Retorna [{id, score, rank, tied, points}].
export function rankEvent(entries) {
  const sorted = entries.slice().sort((a, b) => a.score - b.score);
  const out = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1].score === sorted[i].score) j++;
    const count = j - i + 1, rank = i + 1, pts = tiedPoints(rank, count);
    for (let k = i; k <= j; k++) out.push({ ...sorted[k], rank, tied: count > 1, points: pts });
    i = j + 1;
  }
  return out;
}

export const posLabel = (rank, tied) => (tied ? 'T' + rank : rank + 'º');

// Classificació acumulada. totals: Map id→punts. Empat de punts = mateixa posició.
export function standingsFromTotals(totals, nameOf) {
  const rows = [...totals.entries()].map(([id, pts]) => ({ id, pts }));
  rows.sort((a, b) => b.pts - a.pts || nameOf(a.id).localeCompare(nameOf(b.id), 'ca'));
  let lastPts = null, lastRank = 0;
  rows.forEach((r, i) => {
    if (lastPts === null || Math.abs(r.pts - lastPts) > 1e-9) { lastRank = i + 1; lastPts = r.pts; }
    r.rank = lastRank;
  });
  return rows;
}
