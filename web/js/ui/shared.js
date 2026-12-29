// Peces d'interfície compartides: estat de gestió, modal, tooltip, icones.
import { h } from '../core/util.js?v=07122901';

export const state = { admin: false };
const listeners = new Set();
export const onAdmin = (fn) => listeners.add(fn);
export function setAdmin(v) {
  state.admin = v;
  document.body.classList.toggle('admin', v);
  listeners.forEach((fn) => fn(v));
}

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const modal = () => document.getElementById('modal');
let lastFocus = null;
export function openModal(html) {
  lastFocus = document.activeElement;
  document.getElementById('modalBody').innerHTML = html;
  modal().classList.add('on');
  document.body.style.overflow = 'hidden';
  modal().querySelector('.modal-x').focus();
}
export function closeModal() {
  modal().classList.remove('on');
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]') || e.target === modal()) closeModal();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal().classList.contains('on')) closeModal(); });

// Diàleg de confirmació dins la pàgina (confirm() no funciona dins el visor).
export function confirmBox(title, text, okLabel, onOk) {
  openModal(`<div class="confirm"><h2 id="modalTitle">${h(title)}</h2><p>${text}</p><div class="confirm-b"><button class="btn" data-close>Cancel·lar</button><button class="btn primary" id="cfOk">${h(okLabel)}</button></div></div>`);
  document.getElementById('cfOk').onclick = () => { closeModal(); onOk(); };
}

const tipEl = () => document.getElementById('tip');
export function showTip(html, x, y) {
  const t = tipEl();
  t.innerHTML = html;
  t.classList.add('on');
  const r = t.getBoundingClientRect();
  let left = x - r.width / 2, top = y - r.height - 14;
  left = Math.max(8, Math.min(window.innerWidth - r.width - 8, left));
  if (top < 8) top = y + 16;
  t.style.left = left + 'px';
  t.style.top = top + 'px';
}
export const hideTip = () => tipEl().classList.remove('on');
window.addEventListener('scroll', hideTip, { passive: true });

// Botó de tornar enrere, igual a totes les pàgines: una fletxa rodona dins la capçalera blava, a l'esquerra del títol.
export const backHTML = (tab, name) => `<a class="pback" data-back="${tab}" href="#race" aria-label="Tornar: ${name}" title="${name}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.500 10h-13M9 4.500 3.500 10 9 15.500"/></svg></a>`;
export const icon = {
  up: '<svg viewBox="0 0 10 10"><path d="M5 1 9.5 8h-9z" fill="currentColor"/></svg>',
  down: '<svg viewBox="0 0 10 10"><path d="M5 9 .5 2h9z" fill="currentColor"/></svg>',
  search: '<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cal: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  flag: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  // Un trofeu per competició: copa alta de plata (Race), medalla (Match Play) i trofeu amb nanses (Club Championship).
  cupRace: '<svg class="cup" viewBox="0 0 48 72" aria-hidden="true"><defs><linearGradient id="cupS"><stop offset="0" stop-color="#9fb0d6"/><stop offset=".22" stop-color="#fff"/><stop offset=".5" stop-color="#d3dcf0"/><stop offset=".74" stop-color="#8d9fca"/><stop offset="1" stop-color="#dbe3f5"/></linearGradient></defs><path fill="url(#cupS)" d="M8 4c1 17 4 29 11 36 2 2 2.500 5 2.500 8v5h5v-5c0-3 .5-6 2.500-8 7-7 10-19 11-36z"/><ellipse cx="24" cy="4.500" rx="16.500" ry="2.800" fill="#fff"/><ellipse cx="24" cy="4.800" rx="13.500" ry="1.600" fill="#7f92c2"/><path fill="none" stroke="#6f83b8" stroke-width="1" d="M10.500 17c8 2.500 19 2.500 27 0M12 22c7 2.300 17 2.300 24 0"/><ellipse cx="24" cy="47" rx="4.500" ry="1.600" fill="#fff"/><path fill="url(#cupS)" d="M14 58c0-3 4-5 10-5s10 2 10 5z"/><path fill="#d22d34" d="M11 58h26v3H11z"/><path fill="#fff" d="M9 61h30v8.500H9z"/><path fill="#c3cfea" d="M24 61h15v8.500H24z"/></svg>',
  cupMatch: '<svg class="cup" viewBox="0 0 48 72" aria-hidden="true"><defs><linearGradient id="cupS"><stop offset="0" stop-color="#9fb0d6"/><stop offset=".22" stop-color="#fff"/><stop offset=".5" stop-color="#d3dcf0"/><stop offset=".74" stop-color="#8d9fca"/><stop offset="1" stop-color="#dbe3f5"/></linearGradient></defs><path fill="#d22d34" d="M6 2h13l9 27-9 4z"/><path fill="#fff" d="M10.300 2h4.400l9 29-3 1.400z"/><path fill="#a81f27" d="M42 2H29l-9 27 9 4z"/><path fill="#dfe6f6" d="M37.700 2h-4.400l-9 29 3 1.400z"/><rect x="19" y="27" width="10" height="5" rx="1.500" fill="#fff"/><circle cx="24" cy="50" r="19.500" fill="url(#cupS)"/><circle cx="24" cy="50" r="15" fill="none" stroke="#6f83b8" stroke-width="1.200"/><path fill="#0a2064" d="M26.800 41v18h-4.300V46.400l-3.600 1.200v-3.700l5-2.900z"/></svg>',
  cupClub: '<svg class="cup" viewBox="0 0 56 72" aria-hidden="true"><defs><linearGradient id="cupS"><stop offset="0" stop-color="#9fb0d6"/><stop offset=".22" stop-color="#fff"/><stop offset=".5" stop-color="#d3dcf0"/><stop offset=".74" stop-color="#8d9fca"/><stop offset="1" stop-color="#dbe3f5"/></linearGradient></defs><path fill="none" stroke="#dbe3f5" stroke-width="3.200" d="M14 12H4.500c0 12 4 18 13 20M42 12h9.500c0 12-4 18-13 20"/><path fill="url(#cupS)" d="M12 5h32v15c0 12-5 19-12.500 21v8h-7v-8C17 39 12 32 12 20z"/><rect x="10" y="3" width="36" height="4" rx="2" fill="#fff"/><path fill="url(#cupS)" d="M18 56c0-4 4-7 10-7s10 3 10 7z"/><path fill="#488852" d="M14 56h28v3H14z"/><path fill="#fff" d="M12 59h32v10.500H12z"/><path fill="#c3cfea" d="M28 59h16v10.500H28z"/></svg>',
  // Siluetes dels mateixos trofeus, per al costat del nom.
  silRace: '<svg class="sil" viewBox="0 0 16 24" aria-hidden="true"><path d="M1.500 1h13c-.3 6-1.700 10.300-4.700 13-.6.6-.8 1.500-.8 2.500V18h2.500l.8 2H3.700l.8-2H7v-1.500c0-1-.2-1.900-.8-2.500C3.200 11.300 1.800 7 1.500 1zM2.500 21h11v2.500h-11z"/></svg>',
  silMatch: '<svg class="sil" viewBox="0 0 16 24" aria-hidden="true"><path d="M1.500.5h4.700L8 5.500l1.800-5h4.700l-3.600 9H5.100z"/><path fill-rule="evenodd" d="M8 9.500a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm1.300 3.200H7.600l-2 1.300v1.900l1.500-.8v5.200h2.200z"/></svg>',
  silClub: '<svg class="sil" viewBox="0 0 22 24" aria-hidden="true"><path d="M5.500 1h11v6.500c0 3.800-1.700 6.200-4.300 7V18h2.300l.8 2H6.700l.8-2h2.300v-3.500c-2.600-.8-4.300-3.200-4.300-7zM5.500 21h11v2.500h-11z"/><path fill="none" stroke="currentColor" stroke-width="1.700" d="M5.800 3.800H1.500c0 4 1.500 6 5 6.700M16.200 3.800h4.300c0 4-1.500 6-5 6.700"/></svg>',
  podium: '<svg class="podi" viewBox="0 0 20 18" aria-hidden="true"><path d="M7.500 6h5v11h-5z"/><path d="M1.500 9.500h6V17h-6zM12.500 11.500h6V17h-6z"/><circle cx="10" cy="2.500" r="1.500"/></svg>',
  trophy: '<svg class="ico" viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 20h8M9 17h6"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 5v14l11-7z"/></svg>',
  pause: '<svg class="ico" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  undo: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  shuffle: '<svg class="ico" viewBox="0 0 24 24"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  reset: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  check: '<svg class="ico" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  card: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11"/></svg>',
  ext: '<svg class="ico" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};

export function moveHTML(m) {
  if (m == null) return '<span class="eq">·</span>';
  if (m > 0) return `<span class="up" aria-label="Puja ${m}">${icon.up}${m}</span>`;
  if (m < 0) return `<span class="dn" aria-label="Baixa ${-m}">${icon.down}${-m}</span>`;
  return '<span class="eq" aria-label="Sense canvis">–</span>';
}
