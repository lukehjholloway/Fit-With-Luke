// The home page: the "log this set" demo, the sign-up form, and the bits config.js can change.
import { CONFIG } from './config.js';
import { EXERCISES } from './library.js';
import { prescribe, historyOf, addDays, dayKey } from './engine.js';
import { isLive, local, sendLead } from './store.js';
import { burst, drive, autoplay } from './motion.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const form = $('#form'), F = form.elements, q = new URLSearchParams(location.search), PATHS = ['dancers', 'athletes', 'everyone'];
const GOALS = {
  dancers: ['Join the next dance group', 'Hold lower levels for longer', 'Get ready for a show', 'Stop my knees from hurting', 'Get stronger all over'],
  athletes: ['Get faster', 'Jump higher and hit harder', 'Get stronger for the season', 'Come back after time off'],
  everyone: ['Get strong', 'Get back in shape', 'Have a plan I can stick to', 'Move without aches'],
};

/* ---------- what config.js controls ---------- */
const slots = CONFIG.showSlots, make = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const slot = text => make('div', { className: 'slot', textContent: text }), pic = f => 'fwl/img/' + f;
const still = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches, thrifty = navigator.connection?.saveData;
$$('[data-link]').forEach(a => { const k = a.dataset.link, v = CONFIG[k]; if (v) a.href = k === 'email' ? 'mailto:' + v : k === 'dancePage' ? v.replace(/^\//, '') : v; });
$$('[data-text]').forEach(e => { const v = CONFIG[e.dataset.text]; if (v) e.textContent = v; });
$$('[data-photo]').forEach(i => { const f = CONFIG.photos[i.dataset.photo]; if (f) { i.src = pic(f); i.hidden = false; } else if (slots) i.replaceWith(slot(`${i.alt}: photo goes here`)); });
if (!CONFIG.takesMinors) $$('.minor').forEach(e => e.remove());

// The top of the page: Luke's photo or clip fills it when there is one, and the try-out moves just below.
const { hero, heroVideo } = CONFIG.photos;
if (hero || heroVideo || slots) {
  const box = $('#top'); box.classList.add('pic'); document.body.classList.add('haspic'); $('#trial').append($('#try')); $('#trial').hidden = false;
  if (heroVideo && !still && !thrifty) { const v = make('video', { className: 'bg', src: pic(heroVideo), muted: true, loop: true, playsInline: true, autoplay: true }); if (hero) v.poster = pic(hero); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; box.prepend(v); }
  else if (hero) box.prepend(make('img', { className: 'bg', src: pic(hero), alt: '', fetchPriority: 'high' }));
  else if (slots) box.prepend(slot('Photo or clip of Luke coaching goes here'));
}
$('#top').classList.add('ready');

// Price and start date
if (CONFIG.dancePrice) { $('#price').textContent = CONFIG.dancePrice; $('#cost').textContent = `The dance group is ${CONFIG.dancePrice}.`; }
if (CONFIG.danceStart) { const j = $('#join'); j.textContent = 'Save my spot'; j.href = CONFIG.dancePage.replace(/^\//, ''); delete j.dataset.path; }
if (slots) { if (!CONFIG.dancePrice) $('#price').textContent = 'Luke adds this'; if (!CONFIG.danceStart) $('[data-text=danceStart]').textContent = 'Luke adds this'; }

// Dancer clips
if (CONFIG.results?.length) {
  $('#results').hidden = false;
  for (const r of CONFIG.results) {
    const v = make('video', { controls: true, playsInline: true, preload: 'none', poster: r.poster }), f = make('figure', {}, v, make('figcaption', {}, make('b', { textContent: r.title }), make('span', { textContent: r.note }))), [w, h] = r.shape.split('/').map(Number);
    if (r.video) v.src = r.video; v.setAttribute('aria-label', `${r.title}, ${r.note}`); f.style.setProperty('--w', w / h); f.style.setProperty('--shape', r.shape); $('#clips').append(f);
    v.addEventListener('play', () => { if (!v.dataset.auto) $$('#clips video').forEach(o => o !== v && o.pause()); });   // pressing play on one stops the other
  }
  autoplay($$('#clips video').filter(v => v.src), still);
}

// Reviews
const real = CONFIG.reviews.filter(r => r.quote && r.name);
if (real.length || slots) {
  $('#reviews').hidden = false; const box = $('#reviews div');
  for (const r of real) box.append(make('figure', {}, make('blockquote', { textContent: r.quote }), make('figcaption', {}, ...(r.photo ? [make('img', { src: pic(r.photo), alt: '', loading: 'lazy' })] : []), make('span', {}, make('b', { textContent: r.name }), [r.who, r.gift].filter(Boolean).join(', ')))));
  if (!real.length) for (let i = 0; i < 3; i++) box.append(slot('A real client review goes here, with their name'));
}
$('.demo').hidden = isLive();

/* ---------- where this visitor came from ---------- */
const source = local.get('src') || {};
for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) if (q.get(k)) source[k] = q.get(k).slice(0, 80);
try { const h = document.referrer && new URL(document.referrer).hostname; if (h && h !== location.hostname && !source.ref) source.ref = h.slice(0, 80); } catch { /* no referrer */ }
if (Object.keys(source).length) local.set('src', source);

/* ---------- try the app. The same math the athlete app uses. ---------- */
const today = dayKey(), target = (item, sets, t, left, pain) => prescribe(item, EXERCISES[item.ex], historyOf([{ date: addDays(today, -3), finished_at: 'x', items: [{ ex: item.ex, left, pain, t: { sets: 3, ...t }, sets: Array.from({ length: 3 }, () => ({ ...sets, done: true })) }] }], item.ex), { today, level: 'good' });
function answer(big, small) { const n = $('#next'); $('strong', n).textContent = big; $('span', n).textContent = small; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); }
const press = (list, b) => list.forEach(z => z.setAttribute('aria-pressed', z === b));

function lifted(n) {
  const pain = n === 'pain', t = target({ ex: 'goblet-squat', sets: 3, lo: 8, hi: 10, rir: 2 }, { w: 50, r: 10 }, { lo: 8, hi: 10, w: 50 }, pain ? 2 : +n, pain);
  answer(`${t.w} lb`, pain ? 'It goes lighter, and Luke gets a note so he can check on you.' : `${t.note} Aim for ${t.lo} to ${t.hi} reps.`);
}
const lifts = $$('[data-panel=lift] [data-n]'); lifts.forEach(b => b.addEventListener('click', () => { press(lifts, b); lifted(b.dataset.n); }));

function held(s) {
  if (s < 5) return answer('Try again', 'Get set, sink low, then tap to start.');
  const t = target({ ex: 'low-hold', sets: 3, lo: 20, hi: 30, rir: 1 }, { r: s }, { lo: Math.max(5, s - 10), hi: s }, 2, false);
  answer(s >= 90 ? 'You own it' : `${t.hi} seconds`, s >= 90 ? 'That level is yours. Luke would give you a harder one.' : `You held ${s}. Next time it's three holds of ${t.hi} seconds at the same low level.`);
}
const ring = $('#ring'), LAP = 60, holds = $$('#holds button'); let from = 0, beat;
// The ring fills and heats up from gold to orange. Past 20 seconds it starts to shake, like your legs do.
const paint = s => { $('#secs').textContent = Math.floor(s); $('.fill', ring).style.strokeDasharray = `${Math.min(100, (s / LAP) * 100)} 100`; ring.style.setProperty('--heat', Math.min(100, Math.round((s / 45) * 100)) + '%'); ring.style.setProperty('--shake', from ? Math.min(2.4, Math.max(0, (s - 20) / 14)).toFixed(2) + 'px' : '0px'); };
function stop() { clearInterval(beat); const s = Math.min(90, Math.floor((Date.now() - from) / 1000)); from = 0; ring.classList.remove('live'); paint(s); $('i', ring).textContent = 'Tap to go again'; ring.setAttribute('aria-label', `Held ${s} seconds. Start again`); held(s); if (s >= 5) { burst(ring, still); navigator.vibrate?.(40); } }
ring.addEventListener('click', () => {
  if (from) return stop(); press(holds); from = Date.now(); ring.classList.add('live'); paint(0); $('i', ring).textContent = 'Tap to stop'; ring.setAttribute('aria-label', 'Stop the hold'); answer('Hold it', 'Shoulders quiet. Keep breathing.');
  beat = setInterval(() => { const s = (Date.now() - from) / 1000; paint(s); if (s >= 90) stop(); }, 100);
});
holds.forEach(b => b.addEventListener('click', () => { clearInterval(beat); from = 0; ring.classList.remove('live'); press(holds, b); paint(+b.dataset.s); $('i', ring).textContent = 'Tap to try it'; ring.setAttribute('aria-label', 'Start the hold'); held(+b.dataset.s); }));
const tries = $$('[data-try]');
function pickTry(k) { if (from) stop(); press(tries, tries.find(b => b.dataset.try === k)); $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== k; }); answer('Your turn', "Luke's app sets your next target from what you just did."); }
tries.forEach(b => b.addEventListener('click', () => pickTry(b.dataset.try)));

/* ---------- the form ---------- */
let step = 1;
const pick = n => $(`[name=${n}]:checked`, form)?.value || '';
function setPath(p) { if (!PATHS.includes(p)) return; $(`[name=path][value=${p}]`, form).checked = true; drawGoals(); }
function drawGoals() {
  const box = $('#goals'), was = pick('goal'); box.textContent = '';
  for (const g of [...(GOALS[pick('path')] || []), 'Something else']) { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); l.className = 'opt'; i.type = 'radio'; i.name = 'goal'; i.value = g; i.checked = g === was; s.textContent = g; l.append(i, s); box.append(l); }
}
function show(n, focus = true) {
  const back = n < step, moved = n !== step, was = form.offsetHeight; step = n; form.style.setProperty('--done', n / 3); $$('[data-step]', form).forEach(f => { f.hidden = +f.dataset.step !== n; }); $('#steps').textContent = `Step ${n} of 3`; $('#back').hidden = n === 1; $('#go').textContent = n === 3 ? 'Send to Luke' : 'Next'; $('#err').textContent = '';
  $('.kid').hidden = !F.child?.checked; if (focus) $(`[data-step="${n}"] input`, form)?.focus({ preventScroll: true });
  if (!moved || still || !form.animate) return; const ease = 'cubic-bezier(.2, .7, .2, 1)', now = form.offsetHeight;      // the next question slides in, and the card grows or shrinks to fit it
  $(`[data-step="${n}"]`, form).animate([{ opacity: 0, transform: `translateX(${back ? -56 : 56}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: ease });
  if (was && was !== now) form.animate([{ height: was + 'px', overflow: 'clip' }, { height: now + 'px', overflow: 'clip' }], { duration: 280, easing: ease });
}
const fail = (msg, name) => { $('#err').textContent = msg; $$('[aria-invalid]', form).forEach(e => e.removeAttribute('aria-invalid')); const el = name && F[name]; if (el?.setAttribute) { el.setAttribute('aria-invalid', 'true'); el.focus(); } return false; };
const okEmail = v => /^[^@\s<>]+@[^@\s<>]+\.[a-z]{2,}$/i.test(v);
function check() {
  if (step === 1) return pick('path') ? true : fail('Pick one so Luke knows how to help.');
  if (step === 2) return pick('goal') ? true : fail('Pick the closest one.');
  const n = F.name.value.trim(); if (!n || /[<>]|https?:/i.test(n)) return fail('Add your name.', 'name');
  if (!okEmail(F.email.value.trim())) return fail('Check your email address.', 'email');
  const d = F.phone.value.replace(/\D/g, ''); if (d && d.length < 7) return fail('That phone number looks short.', 'phone');
  if (!F.consent.checked) return fail('Tick the box so Luke can write back.', 'consent');
  return true;
}
const build = () => { const phoneOk = !!(F.phone.value.trim() && F.phone_ok.checked); return { name: F.name.value.trim(), email: F.email.value.trim().toLowerCase(), phone: F.phone.value.trim(), phone_ok: phoneOk, path: pick('path'), goal: pick('goal'), training_for: F.child?.checked ? 'child' : 'me', message: F.message.value.trim(), website: F.website.value, source, consent_text: CONFIG.leadConsent + (phoneOk ? ' ' + CONFIG.whatsappConsent : '') }; };
const mailto = l => `mailto:${CONFIG.email}?subject=${encodeURIComponent('Training with you')}&body=${encodeURIComponent(`Hi Luke,\n\nI'm ${l.name}. I want to: ${l.goal}.\n${l.message ? l.message + '\n' : ''}\n${l.email}${l.phone ? '\n' + l.phone : ''}`)}`;
// Luke's calendar opens right on the page. It only loads when someone gets this far, so Calendly doesn't see every visitor.
function calendar(title, text) {
  form.hidden = true; const t = $('#thanks'), u = CONFIG.calendly; $('#thanks-h').textContent = title; $('#thanks-p').textContent = text; t.hidden = false; $('#start').classList.add('booking');
  if (!$('#cal iframe') && /^https:\/\/calendly\.com\//.test(u)) $('#cal').append(make('iframe', { src: `${u}?embed_domain=${encodeURIComponent(location.hostname)}&embed_type=Inline`, title: "Pick a time on Luke's calendar" }));
  $('#start').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); t.focus({ preventScroll: true });
}
function thanks() { local.del('lead'); calendar('Got it. Now pick your time.', 'Luke has your answers. The call is free and takes 30 minutes.'); }
$('#skip').addEventListener('click', () => calendar('Pick your time', 'The call is free and takes 30 minutes.'));
addEventListener('message', e => { if (e.origin === 'https://calendly.com' && e.data?.event === 'calendly.event_scheduled') { $('#thanks-h').textContent = "You're booked"; $('#thanks-p').textContent = 'Check your email for the details. See you then.'; track('Schedule'); } });

form.addEventListener('submit', async e => {
  e.preventDefault(); if (!check()) return; if (step < 3) return show(step + 1);
  const go = $('#go'), lead = build(); go.disabled = true; go.textContent = 'Sending...'; $('#err').textContent = ''; local.set('lead', lead);      // kept on this device until it is really saved
  try { const r = await sendLead(lead); if (r.ok) track('Lead'); thanks(); }
  catch (err) {
    if (err.field) { local.del('lead'); fail({ name: 'Check your name.', email: 'Check your email address.', consent: 'Tick the box so Luke can write back.' }[err.field], err.field); }
    else { fail("That didn't send. Your answers are still here, so try again, or "); const a = document.createElement('a'); a.href = mailto(lead); a.textContent = 'send it by email'; $('#err').append(a, '.'); }
  }
  go.disabled = false; go.textContent = 'Send to Luke';
});
$('#back').addEventListener('click', () => show(step - 1));
form.addEventListener('change', e => { if (e.target.name === 'path') drawGoals(); if (e.target.name === 'child') $('.kid').hidden = !e.target.checked; e.target.removeAttribute('aria-invalid'); });
// Tapping an answer moves on by itself. Arrow keys only change the answer, so keyboard users press Next.
let tapped = 0; form.addEventListener('pointerup', e => { if (e.target.closest?.('.opt')) tapped = Date.now(); });
form.addEventListener('click', e => { if (step < 3 && e.target.matches?.('.opt input') && Date.now() - tapped < 500) { tapped = 0; const s = step; setTimeout(() => { if (step === s && check()) show(s + 1, false); }, 240); } });
F.phone.addEventListener('input', () => { $('#phoneok').hidden = !F.phone.value.trim(); });
$$('[data-path]').forEach(a => a.addEventListener('click', () => {
  if (!a.dataset.path) return; setPath(a.dataset.path); const g = a.dataset.goal && $$('[name=goal]', form).find(r => r.value === a.dataset.goal); if (g) g.checked = true; show(g ? 3 : Math.max(step, 2), false);
}));

/* ---------- the free workouts: leave an email, get them right away ---------- */
const free = $('#freeform');
free.addEventListener('submit', async e => {
  e.preventDefault(); const E = free.elements, err = $('.err', free), b = $('button', free), name = E.name.value.trim(), email = E.email.value.trim().toLowerCase(); [E.name, E.email].forEach(i => i.removeAttribute('aria-invalid'));
  const no = (msg, el) => { err.textContent = msg; el?.setAttribute('aria-invalid', 'true'); el?.focus(); }; err.textContent = '';
  if (!name || /[<>]|https?:/i.test(name)) return no('Add your name.', E.name); if (!okEmail(email)) return no('Check your email address.', E.email);
  b.disabled = true; b.textContent = 'Sending...';
  try { const r = await sendLead({ name, email, phone: '', phone_ok: false, path: 'dancers', goal: 'Free workout', training_for: 'me', message: '', website: E.website.value, source, consent_text: CONFIG.freeConsent }); if (r.ok) track('CompleteRegistration'); free.hidden = true; $('#got').hidden = false; $('#got').focus({ preventScroll: true }); if (!F.name.value) { F.name.value = name; F.email.value = email; } }
  catch (x) { x.field === 'email' ? no('Check your email address.', E.email) : no("That didn't send. Check your connection and try again."); }
  b.disabled = false; b.textContent = 'Send me the workouts';
});

// Someone who lost signal last time gets their answers back.
const kept = local.get('lead');
if (kept) { setPath(kept.path); for (const k of ['name', 'email', 'phone', 'message']) F[k].value = kept[k] || ''; if (F.child) F.child.checked = kept.training_for === 'child'; const g = $$('[name=goal]', form).find(r => r.value === kept.goal); if (g) g.checked = true; $('#phoneok').hidden = !kept.phone; }

/* ---------- the stage or the season: one tap turns the top of the page into theirs ---------- */
// Links like /?for=dancers, /?for=athletes and /?for=everyone open on that version.
const line = $('.hero .btn.line'), START = { h: $('#h1').textContent, sub: $('#sub').textContent, cta: line.textContent, href: '#free' }, how = { cta: 'See how it works', href: '#how' };
const VERSIONS = {
  dancers: { h: 'Hold your levels to the last beat', sub: "Strength coaching built for 'Ori Tahiti and hula dancers. Train online, with no equipment.", cta: START.cta, href: '#free', photo: CONFIG.photos.dancers },
  athletes: { h: 'Get faster and stronger for your season', sub: 'Speed, power and strength for athletes, from a coach who played college and pro football.', ...how, photo: CONFIG.photos.football },
  everyone: { h: 'Get strong and stay with it', sub: 'Strength coaching that fits your week, from a coach who played pro football. In San Diego and online.', ...how },
};
const top = $('#top'), sides = $$('#side button'), offers = $$('.offers article'), scenes = {}; let side = '';
function scene(k) {   // a painted block with Luke's photo cut into it, wiped across the first photo
  if (scenes[k] || !top.classList.contains('pic') || k === 'everyone') return scenes[k];
  const s = scenes[k] = make('div', { className: 'scene ' + k }), f = VERSIONS[k].photo; s.setAttribute('aria-hidden', 'true');
  if (f) { const i = make('img', { src: pic(f), alt: '' }); i.addEventListener('load', () => i.classList.add('in')); s.append(i); } $('.lead').before(s); return s;
}
function choose(k, quick, first) {
  const v = VERSIONS[k] || START, s = k && scene(k), old = side; side = k;
  for (const o of Object.values(scenes)) o.classList.toggle('under', o !== s && o.classList.contains('open'));
  if (s) { if (quick) s.classList.add('quick'); $('.lead').before(s); void s.offsetWidth; s.classList.add('open'); }
  setTimeout(() => { for (const o of Object.values(scenes)) if (o !== scenes[side]) o.classList.remove('open', 'under', 'quick'); }, s && !quick && !still ? 750 : 0);
  document.body.dataset.side = k; sides.forEach(b => b.setAttribute('aria-pressed', b.dataset.side === k));
  $('#h1').textContent = v.h; $('#sub').textContent = v.sub; line.textContent = v.cta; line.href = v.href; top.classList.remove('opening');
  if (!quick && old !== k) { const l = $('.lead'); l.classList.remove('turn'); void l.offsetWidth; l.classList.add('turn'); }
  if (k) { if (!first) setPath(k); $('.offers').prepend($('#' + k)); pickTry(k === 'dancers' ? 'hold' : 'lift'); } else offers.forEach(o => $('.offers').append(o));
}
sides.forEach(b => { b.addEventListener('click', () => choose(side === b.dataset.side ? '' : b.dataset.side)); b.addEventListener('pointerenter', () => scene(b.dataset.side)); b.addEventListener('focus', () => scene(b.dataset.side)); });
const want = q.get('for');
if (PATHS.includes(want)) choose(want, true);
else choose('dancers', true, true);   // dancers come first; the form still asks who's training
if (!PATHS.includes(want) && !still && !(window.scrollY > 20)) { try { if (!sessionStorage.fwl_opened) { sessionStorage.fwl_opened = 1; top.classList.add('opening'); } } catch { /* private window */ } }   // the three words land one by one, once a visit
drawGoals(); show(1, false);

/* ---------- the button at the bottom of a phone hides while the form is on screen ---------- */
const sticky = $('.sticky');
if ('IntersectionObserver' in window) { const seen = new Set(), io = new IntersectionObserver(es => { es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); sticky.classList.toggle('off', seen.size > 0); }, { rootMargin: '0px 0px -30% 0px' }); io.observe($('#top')); io.observe($('#start')); }   // hidden while a bigger button is on screen

/* ---------- sections rise into place as you reach them ---------- */
if (!still && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  for (const s of ['.say', '.clips figure', '.reviews h2', '.reviews figure', '.offers article > *', '.free > *', '.how h2', '.how li', '.inner > *:not(.drive)', '.faith > *', '.intro', '#form', '.faq > *']) $$(s).forEach((e, i) => { if (e.getBoundingClientRect().top < innerHeight) return; e.classList.add('rv'); e.style.setProperty('--i', s === '.how li' ? i : i % 2); io.observe(e); });
}

drive($('#drive'), still);

/* ---------- Meta pixel (optional): off until config.js has an ID and the visitor says yes ---------- */
function track(ev) { if (window.fbq) window.fbq('track', ev); }
function loadPixel() {
  const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); }; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; window._fbq = f;
  const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.append(s); f('init', CONFIG.metaPixelId); f('track', 'PageView');
}
if (/^\d{8,20}$/.test(CONFIG.metaPixelId) && !navigator.globalPrivacyControl) {
  const a = local.get('ads'); if (a === 'yes') loadPixel();
  else if (!a) { const d = document.createElement('div'); d.className = 'ask'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Ad cookies'); d.innerHTML = '<p>Can we use a Meta cookie to see which ads bring people here?</p><div class="row"><button class="btn">Yes</button><button class="btn line">No thanks</button></div>'; const [y, n] = $$('button', d); y.onclick = () => { local.set('ads', 'yes'); loadPixel(); d.remove(); }; n.onclick = () => { local.set('ads', 'no'); d.remove(); }; document.body.append(d); }
}
