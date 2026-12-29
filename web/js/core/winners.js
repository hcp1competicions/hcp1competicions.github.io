// Guanyadors de la temporada: desempats i premis no acumulatius.
import { hcpValue } from './util.js?v=de7e0b6a';

// Premis per lloc. "months" ordena quin premi és millor.
const year = { months: 12, label: 'Abonament anual' }, half = { months: 6, label: 'Semestre gratuït' }, quarter = { months: 3, label: 'Trimestre gratuït' }, two = { months: 2, label: '2 mesos gratuïts' }, one = { months: 1, label: '1 mes gratuït' };
export const PRIZES = { scratch: [year, half, quarter, two, one], femenina: [year, quarter, one], handicap: [year, half, quarter, two, one] };

// Empat a punts: més proves jugades; després, al scratch el handicap més alt i al handicap el més baix; i, si cal, més victòries, segons i tercers llocs.
export const byMerit = (cat) => (a, b) => b.pts - a.pts || b.pj - a.pj || (cat === 'handicap' ? hcpValue(a.hcp) - hcpValue(b.hcp) : hcpValue(b.hcp) - hcpValue(a.hcp)) || b.wins - a.wins || b.seconds - a.seconds || b.thirds - a.thirds;

// tables: { scratch, femenina, handicap } amb les files del rànquing.
// Es reparteix del premi més gran al més petit, i cadascú se'n queda només un. Si dos premis valen igual, passa davant el scratch.
export function seasonWinners(tables) {
  const order = Object.fromEntries(Object.keys(PRIZES).map((c) => [c, tables[c].slice().sort(byMerit(c))]));
  const slots = Object.entries(PRIZES).flatMap(([cat, l], k) => l.map((prize, i) => ({ cat, place: i + 1, prize, k })));
  slots.sort((a, b) => b.prize.months - a.prize.months || a.k - b.k || a.place - b.place);
  const got = new Map(), out = { scratch: [], femenina: [], handicap: [] }, skipped = [];
  for (const s of slots) {
    const p = order[s.cat].find((r) => !got.has(r.id));
    if (!p) continue;
    got.set(p.id, s);
    out[s.cat][s.place - 1] = { place: s.place, prize: s.prize, p };
  }
  for (const cat of Object.keys(PRIZES)) {
    const w = out[cat].filter(Boolean), end = w.length ? order[cat].indexOf(w.at(-1).p) : -1;
    order[cat].slice(0, end).forEach((p, i) => { const s = got.get(p.id); if (s && s.cat !== cat) skipped.push({ p, cat, place: i + 1, won: s }); });
  }
  return { ...out, skipped };
}
