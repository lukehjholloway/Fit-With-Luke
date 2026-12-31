// The big finish: numbers that count up, and the picture an athlete can share after a personal best.
import { CONFIG } from './config.js';
export const still = () => window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : true;

// <b data-from="50" data-to="55">55</b> counts from 50 to 55.
export function countUp(root) {
  if (!root || still()) return;
  root.querySelectorAll('[data-from]').forEach((el, i) => {
    const a = +el.dataset.from, b = +el.dataset.to; if (!(b > a)) return; const t0 = performance.now() + 260 + i * 140, whole = Number.isInteger(a) && Number.isInteger(b); el.textContent = a;
    const step = t => { if (!el.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / 800)), v = a + (b - a) * (1 - (1 - p) ** 3); el.textContent = whole ? Math.round(v) : v.toFixed(1); if (p < 1) window.requestAnimationFrame(step); else { el.textContent = b; el.classList.add('hit'); } };
    window.requestAnimationFrame(step);
  });
}

// Draws the picture on the phone itself. It holds the exercise, the number and the date. No name, no photo, nothing else.
export async function bestCard({ name, value, unit, small, date }) {
  const W = 1080, H = 1350, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), black = '#14110e';
  await Promise.all(['400 100px "Bebas Neue"', '600 40px Barlow'].map(f => document.fonts.load(f)));
  g.fillStyle = '#ffc23d'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffb21a';
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; g.beginPath(); g.moveTo(W / 2, 640); g.lineTo(W / 2 + Math.cos(a) * 1500, 640 + Math.sin(a) * 1500); g.lineTo(W / 2 + Math.cos(a + .175) * 1500, 640 + Math.sin(a + .175) * 1500); g.fill(); }
  const text = (s, y, size, font = '"Bebas Neue"', weight = 400, max = 936) => { g.font = `${weight} ${size}px ${font}`; while (g.measureText(s).width > max && size > 24) g.font = `${weight} ${--size}px ${font}`; g.fillText(s, 72, y); return size; };
  g.fillStyle = black; g.textBaseline = 'alphabetic'; text('FIT WITH LUKE', 132, 58); text('New personal best', 380, 150);
  text(String(value), 850, 520); g.font = '400 520px "Bebas Neue"'; const w = g.measureText(String(value)).width; g.font = '400 130px "Bebas Neue"'; if (w + 110 + g.measureText(unit).width < 936) g.fillText(unit, 72 + w + 30, 850); else text(unit, 960, 110);
  text(name, 1080, 110); text(small, 1140, 40, 'Barlow', 600);
  g.fillRect(72, 1190, 936, 6); text(date, 1262, 38, 'Barlow', 600); const at = (CONFIG.instagram || '').match(/instagram\.com\/([\w.]+)/)?.[1]; if (at) { g.textAlign = 'right'; g.font = '600 38px Barlow'; g.fillText('Coached by @' + at, W - 72, 1262); }
  return new Promise(done => c.toBlob(done, 'image/png'));
}
export async function share(blob) {
  const file = new File([blob], 'personal-best.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') throw e; } return 'shared'; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
}
