// The movement on the home page that needs code. Everything here is extra: without it, or with "reduce motion"
// turned on, the page shows the same words and pictures standing still.
const NS = 'http://www.w3.org/2000/svg', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const svg = (tag, o = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in o) e.setAttribute(k, o[k]); e.append(...kids); return e; };

// Short lines that shoot out from the middle, once. Used when a hold ends and when the ball reaches the end zone.
export function burst(host, still) {
  if (still) return; host.querySelector('.burst')?.remove();
  const g = svg('svg', { class: 'burst', viewBox: '-100 -100 200 200', 'aria-hidden': 'true' });
  for (let i = 0; i < 16; i++) g.append(svg('line', { x1: 0, y1: -64, x2: 0, y2: i % 2 ? -92 : -80, transform: `rotate(${i * 22.5})`, pathLength: 1 }));
  host.append(g); setTimeout(() => g.remove(), 900);
}

/* ---------- Luke's comeback, played as one long drive down the field ---------- */
// The section stays on screen while you scroll, and the scroll moves the ball from year to year.
// How the ball gets to each stop: [height of the flight, bounces]. It drops at each surgery and gets kicked back out.
const FLIGHT = { fly: [.62, 1], drop: [.3, 3], back: [1, 1] };
export function drive(root, still) {
  if (!root || still || !('IntersectionObserver' in window)) return;
  const pitch = root.querySelector('.pitch'), field = root.querySelector('ol'), stops = [...field.children], n = stops.length - 1;
  const ball = document.createElement('div'); ball.className = 'ball'; ball.setAttribute('aria-hidden', 'true');
  ball.append(Object.assign(document.createElement('i'), {}), svg('svg', { viewBox: '0 0 120 76' },
    svg('path', { d: 'M3 38C22 4 98 4 117 38 98 72 22 72 3 38Z', fill: '#9c4a1a' }), svg('path', { d: 'M27 15q-9 23 0 46M93 15q9 23 0 46', fill: 'none', stroke: '#fff', 'stroke-width': 5 }), svg('path', { d: 'M42 38h36M48 31v14M56 31v14M64 31v14M72 31v14', fill: 'none', stroke: '#fff', 'stroke-width': 3.5, 'stroke-linecap': 'round' })));
  pitch.append(ball); root.classList.add('on'); root.style.setProperty('--stops', n);
  const skin = ball.lastChild, shade = ball.firstChild; let near = false, due = false, landed = -1, mid = [];
  const measure = () => { mid = stops.map(s => s.offsetLeft + s.offsetWidth / 2); paint(); };
  function paint() {
    due = false; const r = root.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight)) * n, i = Math.min(n - 1, Math.floor(p)), m = clamp((p - i - .2) / .66), t = ease(m);
    const to = stops[i + 1], hurt = to.classList.contains('hurtt'), [up, hops] = hurt ? FLIGHT.drop : stops[i].classList.contains('hurtt') ? FLIGHT.back : FLIGHT.fly;
    const x = mid[i] + (mid[i + 1] - mid[i]) * t, y = Math.abs(Math.sin(Math.PI * t * hops)) * up * (hops > 1 ? 1 - t : 1), lie = (k, s) => (stops[k].classList.contains('hurtt') ? 16 : 0) * s;
    field.style.transform = `translate3d(${(pitch.clientWidth / 2 - x).toFixed(1)}px, 0, 0)`;
    skin.style.transform = `translateY(${(-y * pitch.clientHeight * .17).toFixed(1)}px) rotate(${(t * 360 + lie(i, 1 - t) + lie(i + 1, t)).toFixed(1)}deg) scale(${(1 + y * .22).toFixed(3)})`;
    shade.style.transform = `scale(${(1 - y * .45).toFixed(3)})`; shade.style.opacity = (.42 - y * .25).toFixed(2);
    const at = i + (m > .82 ? 1 : 0); if (at === landed) return;
    stops.forEach((s, k) => s.classList.toggle('in', k <= at)); if (at === n && landed >= 0) burst(ball); landed = at;
  }
  const move = () => { if (near && !due) { due = true; requestAnimationFrame(paint); } };
  new IntersectionObserver(es => { near = es[0].isIntersecting; move(); }, { rootMargin: '20% 0px' }).observe(root);
  addEventListener('scroll', move, { passive: true }); addEventListener('resize', measure); measure(); document.fonts?.ready.then(measure);
}

/* ---------- the dancer clips play silently while they are on screen ---------- */
// Nothing downloads until you get there. Slow or data-saving phones keep the picture and the play button.
export function autoplay(clips, still) {
  const net = navigator.connection; if (still || net?.saveData || /2g|3g/.test(net?.effectiveType || '') || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: seen }) => {
    if (seen && !v.dataset.hands) { v.muted = true; v.loop = true; v.dataset.auto = '1'; v.play()?.catch?.(() => { delete v.dataset.auto; }); }
    else if (!seen && !v.paused) { v.dataset.away = '1'; v.pause(); }
  }), { threshold: .45 });
  clips.forEach(v => {
    v.addEventListener('pause', () => { if (v.dataset.away) delete v.dataset.away; else { v.dataset.hands = '1'; delete v.dataset.auto; } });      // they paused it, so it stays paused
    v.addEventListener('volumechange', () => { if (!v.muted) { delete v.dataset.auto; clips.forEach(o => { if (o !== v) o.pause(); }); } });
    io.observe(v);
  });
}
