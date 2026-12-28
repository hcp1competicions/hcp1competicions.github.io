// Peces d'interfície compartides: estat de gestió, modal, tooltip, icones.
import { h } from '../core/util.js';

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

export const icon = {
  up: '<svg viewBox="0 0 10 10"><path d="M5 1 9.5 8h-9z" fill="currentColor"/></svg>',
  down: '<svg viewBox="0 0 10 10"><path d="M5 9 .5 2h9z" fill="currentColor"/></svg>',
  search: '<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cal: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  flag: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  // Un trofeu per competició: copa alta (Race), medalla (Match Play) i trofeu amb nanses (Club Championship).
  cupRace: '<svg class="cup" viewBox="0 0 64 72" aria-hidden="true"><path fill="#eef2fc" d="M16 5h32c0 17-5 29-12 36l-1 11h-6l-1-11C21 34 16 22 16 5z"/><path fill="#b4c2e8" d="M32 5h16c0 17-5 29-12 36l-1 11h-3z"/><path fill="#fff" d="M21 9h4c0 11 2 19 5 26-6-6-9-15-9-26z"/><rect x="14" y="3" width="36" height="4" rx="2" fill="#fff"/><path fill="#d5def4" d="M26 51h12l3 6H23z"/><rect x="19" y="57" width="26" height="11" rx="1.5" fill="#d3222a"/><rect x="19" y="57" width="26" height="2.5" fill="#fff"/></svg>',
  cupMatch: '<svg class="cup" viewBox="0 0 64 72" aria-hidden="true"><path fill="#d3222a" d="M14 3h14l10 25-9 5z"/><path fill="#eef2fc" d="M50 3H36L26 28l9 5z"/><path fill="#2f8f4e" d="M45.300 3h-4.700L30.600 30.400l2.200 1.300z"/><circle cx="32" cy="48" r="20" fill="#eef2fc"/><path fill="#b4c2e8" d="M32 28a20 20 0 0 1 0 40z"/><circle cx="32" cy="48" r="15.500" fill="#0a2063"/><path stroke="#fff" stroke-width="2.200" stroke-linecap="round" d="M28 57V39"/><path fill="#d3222a" d="M29 38.500l11 4.500-11 4.500z"/><ellipse cx="30" cy="57.500" rx="7" ry="1.800" fill="#2f8f4e"/></svg>',
  cupClub: '<svg class="cup" viewBox="0 0 64 72" aria-hidden="true"><path fill="none" stroke="#d5def4" stroke-width="3.600" d="M18 13H7c0 13 5 19 14 20M46 13h11c0 13-5 19-14 20"/><path fill="#eef2fc" d="M16 6h32v16c0 11-6 18-13 20v9h-6v-9c-7-2-13-9-13-20z"/><path fill="#b4c2e8" d="M32 6h16v16c0 11-6 18-13 20v9h-3z"/><rect x="14" y="4" width="36" height="4" rx="2" fill="#fff"/><path fill="#fff" d="M20 11h4v11c0 6 2 10 5 13-6-2-9-7-9-13z"/><path fill="#d5def4" d="M24 50h16l3 6H21z"/><rect x="17" y="56" width="30" height="12" rx="1.500" fill="#2f8f4e"/><rect x="17" y="56" width="30" height="2.500" fill="#fff"/></svg>',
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
