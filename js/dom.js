// Escaping, icons and an in-place DOM update that keeps focus, typing and scroll.
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = x => (x === '' || x == null || !Number.isFinite(Number(x)) ? '' : String(Number(x)));
export const thousands = n => Number(n).toLocaleString('en-US');
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const TICK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';
export const icon = paths => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
export const GEAR = icon('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'); // settings sliders
export const LEFT = icon('<path d="M15 5l-7 7 7 7"/>');
export const RIGHT = icon('<path d="M9 5l7 7-7 7"/>');

// a tickable row: the whole row is a toggle button
export const tickRow = (attrs, on, body) => `<button type="button" class="tickrow" aria-pressed="${on}" ${attrs}><span class="dot">${on ? TICK : ''}</span>${body}</button>`;

const keyOf = n => (n.nodeType === 1 ? n.getAttribute('data-key') : null);
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);

function patchElement(from, to) {
  const keepOpen = from.nodeName === 'DETAILS';
  [...from.attributes].forEach(a => { if (!to.hasAttribute(a.name) && !(keepOpen && a.name === 'open')) from.removeAttribute(a.name); });
  [...to.attributes].forEach(a => { if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value); });
  if (from.nodeName === 'TEXTAREA') return;
  if (from.nodeName === 'INPUT') {
    const value = to.getAttribute('value') || '';
    if (from.type !== 'file' && from !== document.activeElement && from.value !== value) from.value = value;
    return;
  }
  morph(from, to);
  if (from.nodeName === 'SELECT') {
    const chosen = to.querySelector('option[selected]');
    if (chosen) from.value = chosen.getAttribute('value');
  }
}

export function morph(from, to) {
  const next = [...to.childNodes];
  next.forEach((node, i) => {
    let old = from.childNodes[i];
    if (old && !same(old, node) && keyOf(node)) {
      const found = [...from.childNodes].slice(i + 1).find(c => same(c, node));
      if (found) old = from.insertBefore(found, old);
    }
    if (!old) from.appendChild(node);
    else if (!same(old, node)) from.replaceChild(node, old);
    else if (node.nodeType === 1) patchElement(old, node);
    else if (old.nodeValue !== node.nodeValue) old.nodeValue = node.nodeValue;
  });
  while (from.childNodes.length > next.length) from.removeChild(from.lastChild);
}
