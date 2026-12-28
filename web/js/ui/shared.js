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
