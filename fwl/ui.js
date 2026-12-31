// Small helpers shared by the athlete and coach pages.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
const show = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(show).join('') : v === false || v == null ? '' : esc(v);
// html`...` escapes every value put into it, so nothing an athlete or a lead types can run as code.
export const html = (parts, ...vals) => new Safe(parts.reduce((out, p, i) => out + p + (i < vals.length ? show(vals[i]) : ''), ''));
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const link = u => (/^(https?:|mailto:|\/)/i.test(u || '') ? u : '');

const P = {
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3', chat: 'M4 5h16v11H9l-5 4z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 6M18 14.8c2.4.7 4 2.5 4 5.2',
  inbox: 'M4 5h16v14H4zM4 14h5l1.5 2h3L15 14h5', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', more: 'M5 12h.01M12 12h.01M19 12h.01',
  check: 'M5 12.5l4.5 4.5L19 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7', alert: 'M12 3l10 18H2zM12 10v5M12 18h.01', play: 'M8 5l11 7-11 7z', back: 'M15 5l-7 7 7 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', copy: 'M8 8h12v12H8zM4 16V4h12',
};
export const icon = (n, s = 22) => new Safe(`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`);

let toastT;
export function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
}

export function sheet(content, look = '') {
  let d = $('#sheet');
  if (!d) { d = document.createElement('dialog'); d.id = 'sheet'; document.body.append(d); d.addEventListener('click', e => e.target === d && d.close()); }
  d.innerHTML = html`<div class="sheet"><button class="icon-btn close" type="button" data-do="closeSheet" aria-label="Close">${icon('x')}</button>${content}</div>`;
  d.className = look; if (!d.open) d.showModal(); d.scrollTop = 0; return d;
}
export const closeSheet = () => { const d = $('#sheet'); if (d?.open) d.close(); };
// A question that needs a clear yes before something goes away.
export const ask = (q, yes, no = 'Keep it') => new Promise(done => {
  const d = sheet(html`<h2>${q}</h2><div class="row"><button class="btn danger" value="y">${yes}</button><button class="btn quiet" value="n">${no}</button></div>`);
  d.addEventListener('close', () => done(false), { once: true });
  $$('button[value]', d).forEach(b => { b.onclick = () => { done(b.value === 'y'); d.close(); }; });
});

// One listener for the whole page: <button data-do="name"> runs acts.name(element)
export function wire(acts) {
  acts.closeSheet ||= closeSheet;
  const run = async (name, el, e) => {
    if (!acts[name]) return;
    try { await acts[name](el, e); } catch (err) { console.error(err); toast(err.message || 'Something went wrong. Try again.'); }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-do]'); if (!el || el.tagName === 'FORM') return;
    if (el.tagName === 'A') e.preventDefault(); run(el.dataset.do, el, e);
  });
  document.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, b = $('button:not([type=button])', f); if (b?.disabled) return;
    if (b) b.disabled = true; await run(f.dataset.do, f, e); if (b) b.disabled = false;
  });
  document.addEventListener('input', e => { if (e.target.dataset.in) run(e.target.dataset.in, e.target, e); });
  document.addEventListener('change', e => { if (e.target.dataset.ch) run(e.target.dataset.ch, e.target, e); });
}
export const fields = f => Object.fromEntries([...f.elements].filter(e => e.name).map(e => [e.name, e.type === 'checkbox' ? e.checked : e.value.trim()]));

export const nice = (k, o = { month: 'short', day: 'numeric' }) => { if (!k) return ''; const [y, m, d] = String(k).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, o); };
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const firstName = n => String(n || '').trim().split(/\s+/)[0];
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch { sheet(html`<h2>Copy this</h2><textarea rows="10" readonly>${text}</textarea>`); $('#sheet textarea').select(); }
}

// A simple line chart. points: [{ x: 'YYYY-MM-DD', y: number }]
export function lineChart(points, unit = '') {
  if (points.length < 2) return html`<p class="mute">One more session and the line starts here.</p>`;
  const W = 340, H = 150, L = 38, R = 46, T = 16, B = 26, ys = points.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = (hi - lo) * 0.15 || hi * 0.05 || 1, a = lo - pad, b = hi + pad, last = points.at(-1);
  const t0 = +new Date(points[0].x), t1 = +new Date(last.x);
  const X = p => L + (W - L - R) * (t1 === t0 ? 0 : (+new Date(p.x) - t0) / (t1 - t0)), Y = v => T + (H - T - B) * (1 - (v - a) / (b - a));
  const f = v => Math.round(v * 10) / 10;
  return html`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="From ${f(points[0].y)} to ${f(last.y)} ${unit}">
    ${[...new Set([lo, hi])].map(v => html`<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`)}
    <polyline pathLength="1" points="${points.map(p => X(p).toFixed(1) + ',' + Y(p.y).toFixed(1)).join(' ')}"/><circle cx="${X(last)}" cy="${Y(last.y)}" r="5"/>
    <text x="${X(last) + 9}" y="${Y(last.y) + 5}" class="now">${Math.round(last.y)}</text>
    <text x="${L}" y="${H - 6}">${nice(points[0].x)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${nice(last.x)}</text></svg>`;
}
export const weekBars = weeks => html`<div class="bars">${weeks.map(w => html`<div><i style="height:${w.plan ? Math.max(4, Math.min(100, (w.done / w.plan) * 100)) : 4}%" class="${w.done >= w.plan ? 'full' : ''}"></i><b>${w.done}</b><span>${w.label}</span></div>`)}</div>`;
