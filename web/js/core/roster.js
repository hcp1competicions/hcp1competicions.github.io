// De les inscripcions als bombos: categoria per hàndicap, places i ordre.
import { hcpValue, shortName } from './util.js?v=3f2b808b';
import { MP_CATS } from './demo.js?v=3f2b808b';

// "(+)2,4", "+2,4" o "2,4" → número (negatiu = plus). Retorna null si no és un hàndicap.
export function parseHcp(text) {
  const t = String(text ?? '').replace(/\s/g, '');
  if (!/^(\(\+\)|\+)?\d{1,2}([.,]\d)?$/.test(t)) return null;
  const v = hcpValue(t);
  return v < -12 || v > 54 ? null : v;
}

export function categoryOf(r) {
  if (r.fem) return 'femenina';
  if (r.hcp <= 0.4) return 'absoluta';
  if (r.hcp <= 6.4) return 'segona';
  return r.hcp <= 21 ? 'tercera' : null;
}

// Si hi ha més inscrits que places, entren per posició al rànquing i, sense rànquing, per ordre d'inscripció.
export function arrange(list) {
  const out = Object.fromEntries(MP_CATS.map((c) => [c.id, { players: [], reserve: [] }]));
  const none = [];
  const order = [...list].sort((a, b) => (a.rk ?? 9999) - (b.rk ?? 9999) || String(a.at).localeCompare(String(b.at)));
  for (const r of order) {
    const id = categoryOf(r);
    if (!id) { none.push(r); continue; }
    const o = out[id];
    (o.players.length < MP_CATS.find((c) => c.id === id).count ? o.players : o.reserve).push(r);
  }
  for (const o of Object.values(out)) o.players.sort((a, b) => a.hcp - b.hcp);
  return { cats: out, none };
}

// Inscripció → jugador tal com el fa servir el Match Play.
export function toPlayer(r) {
  return { id: r.id, name: shortName(`${r.nom} ${r.c1.toUpperCase()}${r.jr ? ' JR' : ''}`), last2: r.c2 || '', hcp: r.hcp };
}
export function markDup(players) {
  const key = (p) => `${p.name}|${p.last2 || ''}`.toUpperCase();
  players.forEach((p) => { p.dup = players.some((q) => q !== p && key(q) === key(p)); });
  return players;
}

// Mínim per poder jugar el quadre, i sempre en múltiples de 6 (tres bombos parells).
export const minPlayers = (places) => (places === 36 ? 24 : 12);
export const canDraw = (n, places) => n % 6 === 0 && n >= minPlayers(places) && n <= places;
