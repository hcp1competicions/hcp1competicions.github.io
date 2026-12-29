// Categories del Match Play. La versió pública no porta cap jugador de prova.
export const MP_CATS = [
  { id: 'absoluta', label: 'Absoluta', count: 36, range: 'HCP plus fins a 0,4', pick: (v) => v < 0 },
  { id: 'segona', label: 'Segona', count: 36, range: 'HCP 0,5 fins a 6,4', pick: (v) => v >= 0.5 && v <= 6.4 },
  { id: 'tercera', label: 'Tercera', count: 18, range: 'HCP 6,5 fins a 21', pick: (v) => v >= 6.5 && v <= 21 },
  { id: 'femenina', label: 'Femenina', count: 18, range: '', hcp: [-1, 24] },
];
export const mpPlayers = () => [];
export const samplePlayers = () => [];
export function mpPots(players) {
  // Mentre s'omple la categoria, els bombos es reparteixen tan iguals com es pot.
  const at = (k) => Math.ceil((k * players.length) / 3);
  return [0, 1, 2].map((k) => players.slice(at(k), at(k + 1)).map((p) => p.id));
}
export function randomResult(rand, diff = 0) {
  const x = rand() + diff * 0.03;
  if (Math.abs(x - 0.5) < 0.08) return { winner: 'as', score: 'AS' };
  const s = ['1 UP', '1 UP', '2&1', '2&1', '3&2', '3&2', '4&3', '5&4', '2 UP'][Math.floor(rand() * 9)];
  return { winner: x < 0.5 ? 'a' : 'b', score: s };
}
