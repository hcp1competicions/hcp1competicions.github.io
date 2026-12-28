// Utilitats comunes: aleatori reproduïble, format de noms i números, escapament.

export function rng(seed) {
  let s = typeof seed === 'number' ? seed >>> 0 : hashSeed(String(seed));
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function gauss(rand) {
  let u = 0, v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const esc = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => esc[c]);

// "Pau ANDRÉS" → {first:"Pau", last:"ANDRÉS"}. El primer cognom sempre en majúscules.
export function splitName(full) {
  const parts = String(full).trim().split(/\s+/);
  const idx = parts.findIndex((p, i) => i > 0 && p === p.toUpperCase() && /[A-ZÀ-Ý]{2}/.test(p));
  if (idx > 0) return { first: parts.slice(0, idx).join(' '), last: parts.slice(idx).join(' ').toUpperCase() };
  return { first: parts[0], last: parts.slice(1).join(' ').toUpperCase() };
}

// Primer cognom sencer, també si és compost ("DE LA CRUZ"), i JR si en porta.
const PARTICLE = new Set(['DE', 'DEL', 'LA', 'LES', 'LOS', 'VAN', 'VON', 'DA', 'DI', 'SAN', 'SANT']);
function oneSurname(last) {
  const jr = last.endsWith(' JR'), t = last.replace(/ JR$/, '').split(' ');
  let i = 0;
  while (i < t.length - 1 && PARTICLE.has(t[i])) i++;
  return t.slice(0, i + 1).join(' ') + (jr ? ' JR' : '');
}

export function nameHTML(full, compact = true) {
  const { first, last } = splitName(full);
  const surname = compact ? oneSurname(last) : last;
  return `<span class="fn">${h(first)}</span> <span class="ln">${h(surname)}</span>`;
}

// Nom sencer: el nom tal qual i els dos cognoms en majúscules i negreta.
export function fullNameHTML(p) {
  if (!p.last2) return nameHTML(p.name);
  const { first, last } = splitName(p.name);
  return `<span class="fn">${h(first)}</span> <span class="sn"><span class="ln">${h(oneSurname(last).replace(/ JR$/, ''))}</span> <span class="ln2">${h(p.last2.toUpperCase())}</span>${last.endsWith(' JR') ? ' <span class="ln">JR</span>' : ''}</span>`;
}

// Un sol cognom: n'hi ha dos que es diuen Albert ANDRES; el CANAL és "Albert ANDRES JR". Amb els dos cognoms no cal JR.
export const isJr = (p) => /^Albert ANDRES$/.test(p.name) && p.last2?.toUpperCase() === 'CANAL';
export const oneNameHTML = (p) => nameHTML(shortName(p.name) + (isJr(p) ? ' JR' : ''));

// Noms compostos: el primer sencer i del segon només la inicial ("Jose Manuel" → "Jose M.").
export function shortName(full) {
  const { first, last } = splitName(full);
  const [a, ...more] = first.split(/\s+/);
  const b = more.find((w) => !PARTICLE.has(w.toUpperCase())); // "Maria Del Sol" → "Maria S."
  return `${a}${b ? ` ${b[0].toUpperCase()}.` : ''} ${last}`;
}

// Inicial del segon cognom, sense partícules: "DE PACO" → "P.", "MARTINEZ DE MORENTIN" → "M.".
export function secondInitial(c2) {
  const words = c2.trim().split(/\s+/);
  return ` ${(words.find((w) => !PARTICLE.has(w.toUpperCase())) || words[0])[0]}.`;
}

export function initials(full) {
  const { first, last } = splitName(full);
  return (first[0] || '') + (last[0] || '');
}

// Hàndicap: valors negatius són "plus", amb el signe entre parèntesis: (+)2,4. Coma decimal catalana.
export function fmtHcp(v) {
  if (typeof v === 'string') v = hcpValue(v);
  if (v == null || Number.isNaN(v)) return '—';
  const s = Math.abs(v).toFixed(1).replace('.', ',');
  return v < 0 ? '(+)' + s : s;
}

export function hcpValue(v) {
  if (typeof v === 'number') return v;
  const s = String(v).trim();
  const plus = s.startsWith('(+)') || s.startsWith('+');
  const n = parseFloat(s.replace('(+)', '').replace('+', '').replace(',', '.'));
  return plus ? -n : n;
}

export const fmtInt = (n) => Math.round(n).toLocaleString('ca-ES');

// Resultat respecte al par tal com surt a les dades ("E", "-2", "+3") i els seus punts stableford (el par són 36).
export const parNum = (v) => parseInt(String(v).replace('−', '-').replace('E', '0'), 10);
export const stableford = (v) => 36 - parNum(v);

export function toPar(n) {
  if (n == null) return '';
  if (n === 0) return 'E';
  return n > 0 ? '+' + n : '−' + Math.abs(n);
}

export function parClass(n) {
  if (n == null) return '';
  return n < 0 ? 'under' : n > 0 ? 'over' : 'even';
}

const MONTHS = ['gen', 'febr', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
export function fmtDate(iso, withYear = false) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${withYear ? ' ' + y : ''}`;
}

// Les proves ocupen dissabte i diumenge: "4–5 set 2027" (o "31 oct – 1 nov" si canvia el mes).
export function fmtRange(start, end, withYear = false) {
  if (!start || start === end) return fmtDate(end, withYear);
  return start.slice(0, 7) === end.slice(0, 7) ? `${+start.slice(8)}–${fmtDate(end, withYear)}` : `${fmtDate(start)} – ${fmtDate(end, withYear)}`;
}

// Cap de setmana sencer, amb el mes escrit: "3-4 de gener", "31 d'octubre - 1 de novembre".
const MONTHS_LONG = ['de gener', 'de febrer', 'de març', 'd\'abril', 'de maig', 'de juny', 'de juliol', 'd\'agost', 'de setembre', 'd\'octubre', 'de novembre', 'de desembre'];
export function fmtWeekend(start, end) {
  const [d1, m1] = [+start.slice(8), +start.slice(5, 7)], [d2, m2] = [+end.slice(8), +end.slice(5, 7)];
  if (start === end) return `${d2} ${MONTHS_LONG[m2 - 1]}`;
  return m1 === m2 ? `${d1}-${d2} ${MONTHS_LONG[m2 - 1]}` : `${d1} ${MONTHS_LONG[m1 - 1]} - ${d2} ${MONTHS_LONG[m2 - 1]}`;
}

export function ordinal(n) { return n + 'º'; }
