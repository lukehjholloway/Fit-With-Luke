// The athlete's app: sign in, today's session, progress, weekly check-in.
import { CONFIG } from './config.js';
import { EXERCISES, TESTS, AREAS } from './library.js';
import * as E from './engine.js';
import { openStore, local, uid, put } from './store.js';
import { html, $, $$, icon, toast, sheet, closeSheet, ask, wire, fields, nice, plural, firstName, lineChart, weekBars, link } from './ui.js';
import { countUp, bestCard, share } from './moment.js';

let store, D, me, view = 'today', lift = '', S = null;           // S is the session being logged right now
const today = () => E.dayKey();
const X = id => ({ ...(EXERCISES[id] || { name: 'Exercise', kind: 'load', cues: [], swap: [], gear: '' }), ...(D?.exercises.find(e => e.id === id)?.data || {}) });
const lib = () => new Proxy({}, { get: (_, id) => X(id) });
const mine = t => D[t].filter(r => r.athlete_id === me.id);
const plan = () => mine('assignments').filter(a => a.active).sort((a, b) => b.start_date.localeCompare(a.start_date))[0];
const finished = () => mine('sessions').filter(s => s.finished_at);
const place = (a = plan()) => E.position(a.program, finished().filter(s => s.assignment_id === a.id).map(s => s.seq), a.start_date, today());
const signed = () => mine('consents').some(c => !me.under_18 || c.signer_role === 'guardian');
const unit = x => ({ load: 'reps', reps: 'reps', time: 'seconds' }[x.kind]);
const each = x => (x.each ? ' each side' : '');
const aim = (t, x) => `${plural(t.sets, 'set')} of ${t.lo === t.hi ? t.hi : `${t.lo} to ${t.hi}`} ${unit(x)}${each(x)}${t.w ? ` at ${t.w} lb` : ''}`;
const root = () => $('#app');

/* ---------- start ---------- */
export async function start() {
  wire(acts); store = await openStore(); store.onChange(syncNote);
  addEventListener('online', () => store.flush()); document.addEventListener('visibilitychange', () => !document.hidden && store.me && store.flush());
  setInterval(() => store.waiting().length && store.flush(), 30000);
  await enter();
}
async function enter() {
  if (!(await store.user())) return draw(signIn());
  const saved = store.cached(); if (saved) { D = saved; pick(); render(); }
  try { const fresh = await store.load('athlete'); if (S && saved) { const keep = S; D = fresh; pick(); S = keep; } else { D = fresh; pick(); render(); } }
  catch (e) { if (!saved) draw(html`<main class="center"><h1>Can't load right now</h1><p>${e.message}</p><button class="btn" data-do="retry">Try again</button></main>`); }
}
function pick() {
  const list = D.athletes.filter(a => a.status !== 'left'), last = local.get('who');
  me = list.find(a => a.id === (me?.id || last)) || list[0]; if (!me) return;
  const d = local.get('draft_' + me.id); S = d && !finished().some(s => s.id === d.id) && d.assignment_id === plan()?.id && E.daysBetween(d.date, today()) <= 1 ? d : null;
}

/* ---------- frame ---------- */
const draw = c => { root().innerHTML = html`${!store.live && html`<p class="demo">Sample data. Nothing here is real, and it stays on this device.</p>`}${c}`; };
function render() {
  if (!me) return draw(notListed());
  if (!signed()) return draw(agreement());
  const v = { today: viewToday, progress: viewProgress, checkin: viewCheckin, me: viewMe }[view];
  draw(html`<header class="top"><b class="logo">Fit With Luke</b><span id="sync"></span></header><main>${v()}</main>
    <nav class="tabs" aria-label="Main">${[['today', 'today', 'Today'], ['progress', 'chart', 'Progress'], ['checkin', 'chat', 'Check-in'], ['me', 'person', 'Me']].map(([k, i, l]) => html`<button data-do="go" data-v="${k}" ${view === k ? html`aria-current="page"` : ''}>${icon(i)}<span>${l}</span></button>`)}</nav>`);
  syncNote();
}
function syncNote() {
  const el = $('#sync'); if (!el || !store.live) return; const n = store.waiting().length;
  el.textContent = store.problem || (n ? 'Saved on this phone. It will sync when you have a signal.' : store.stale ? 'No signal. Showing your saved copy.' : ''); el.className = store.problem ? 'bad' : '';
}

/* ---------- signing in ---------- */
let email = '';
const signIn = () => html`<main class="center door"><b class="logo big">Fit With Luke</b><h1>Your training starts here</h1>
  ${!email ? html`<form data-do="sendCode"><label>Email Luke has for you<input name="email" type="email" autocomplete="email" inputmode="email" required></label><button class="btn">Email me a code</button></form><p class="mute">For athletes under 18, use the parent's email.</p>`
    : html`<form data-do="verify"><p>We sent a code to <b>${email}</b>. It can take a minute, so check spam too.</p><label>Code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></label><button class="btn">Sign in</button></form><button class="link" data-do="otherEmail">Use another email</button>`}
  <p class="mute"><a href="../">Not training with Luke yet? Start here</a></p></main>`;
const notListed = () => html`<main class="center"><h1>You're signed in, but not on Luke's list yet</h1><p>He may have added you under another email. You're signed in as <b>${store.me.email}</b>.</p>
  <a class="btn" href="mailto:${CONFIG.email}">Email Luke</a><button class="link" data-do="signOut">Use another email</button></main>`;
const agreement = () => html`<main class="center"><h1>${me.under_18 ? `Before ${firstName(me.name)} starts` : 'Before you start'}</h1><p>${me.under_18 ? 'A parent or guardian needs to read and agree to this.' : 'Read this once and sign below.'}</p>
  <ul class="terms">${CONFIG.waiver.map(w => html`<li>${w}</li>`)}</ul><p><a href="../privacy/">How your information is kept</a></p>
  <form data-do="sign">${me.under_18 && html`<label class="tick"><input type="checkbox" name="guardian" required><span>I am ${firstName(me.name)}'s parent or legal guardian, and I agree for them.</span></label>`}
  <label>${me.under_18 ? "Parent or guardian's full name" : 'Your full name'}<input name="signer" autocomplete="name" minlength="3" required></label><button class="btn">I agree</button></form><button class="link" data-do="signOut">Sign out</button></main>`;

/* ---------- today ---------- */
function targets(pos, a, ready) {
  const r = E.readiness(ready), log = finished();
  return a.program.days[pos.day].items.map(raw => { const it = E.planItem(raw, pos.phase); return { it, t: E.prescribe(it, X(it.ex), E.historyOf(log, it.ex), ctxFor(it.ex, pos, r)) }; });
}
const ctxFor = (ex, pos, r) => ({ today: today(), level: r?.level, youth: me.under_18, light: pos.light, override: mine('overrides').find(o => o.ex === ex) });

function viewToday() {
  if (S) return viewSession();
  const a = plan(), who = html`<h1>${hello()}, ${firstName(me.name)}</h1>`;
  if (me.status === 'paused') return html`${who}<section class="card"><h2>Your training is paused</h2><p>Your history is safe. Message Luke when you're ready to start again.</p>${contact()}</section>`;
  if (!a) return html`${who}<section class="card"><h2>Luke is building your program</h2><p>It will show up here when it's ready.</p>${contact()}</section>`;
  const wait = E.daysBetween(today(), a.start_date), pos = place(a), p = a.program;
  if (wait > 0) return html`${who}${countdown()}<section class="card"><h2>${p.name} starts ${nice(a.start_date, { weekday: 'long', month: 'long', day: 'numeric' })}</h2><p>${plural(wait, 'day')} to go. ${p.about || ''}</p></section>`;
  if (pos.finished) return html`${who}<section class="card win"><h2>You finished ${p.name}</h2><p>${plural(pos.total, 'session')}, done. Redo your tests on the Progress page so you can see how far you came, then ask Luke what's next.</p>${contact()}</section>`;
  const doneToday = finished().find(s => s.date === today() && s.assignment_id === a.id), day = p.days[pos.day], list = targets(pos, a);
  return html`${who}${countdown()}
    ${replies()}
    <section class="card"><p class="week">Week ${pos.week} of ${p.weeks}${pos.phase ? `, ${pos.phase.name.toLowerCase()} phase` : ''}${pos.light ? ', light week' : ''}</p><div class="meter" role="img" aria-label="${pos.count} of ${pos.total} sessions done"><i style="width:${(pos.count / pos.total) * 100}%"></i></div>
      ${doneToday && html`<p class="ok">${icon('check')} ${doneToday.name} is done for today. Rest up. This one is next.</p>`}
      <h2>${day.name}</h2>${pos.phase?.why && html`<p>${pos.phase.why}</p>`}
      <ol class="plan">${list.map(({ it, t }) => html`<li><b>${X(it.ex).name}</b><span>${aim(t, X(it.ex))}</span>${t.dir === 'up' && html`<em class="up">${icon('up', 16)}${t.note}</em>`}</li>`)}</ol>
      <button class="btn ${doneToday ? 'quiet' : ''}" data-do="begin">${doneToday ? 'Train again today' : 'Start session'}</button></section>`;
}
// The next time this exercise comes up in the program, worked out from the session in hand with the same math as Today.
function nextTime(ex, sess) {
  const p = plan()?.program; if (!p) return null; const per = p.days.length, log = [...finished().filter(s => s.id !== sess.id), { ...sess, finished_at: sess.finished_at || new Date().toISOString() }];
  for (let s = sess.seq + 1; s < per * p.weeks; s++) { const raw = p.days[s % per].items.find(i => i.ex === ex), week = Math.floor(s / per) + 1; if (raw) return E.prescribe(E.planItem(raw, E.phaseOf(p, week)), X(ex), E.historyOf(log, ex), ctxFor(ex, { light: (p.lightWeeks || []).includes(week) }, null)); }
  return null;
}
const used = it => Math.max(0, ...it.sets.filter(s => s.done).map(s => +(X(it.ex).kind === 'load' ? s.w : s.r) || 0));
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const countdown = () => { const n = me.event_on ? E.daysBetween(today(), me.event_on) : -1; return n >= 0 && html`<p class="event"><b>${n}</b><span>${n === 1 ? 'day' : 'days'} to ${me.event_name || 'your date'}</span></p>`; };
const replies = () => { const seen = local.get('seen_' + me.id, ''); const r = mine('checkins').filter(c => c.replied_at && c.replied_at > seen).sort((a, b) => b.replied_at.localeCompare(a.replied_at))[0]; return r && html`<section class="card note"><h3>Luke replied to your check-in</h3><p>${r.reply}</p><button class="link" data-do="seen" data-at="${r.replied_at}">Got it</button></section>`; };
const contact = () => html`<p>${CONFIG.whatsapp ? html`<a class="btn quiet" href="https://wa.me/${CONFIG.whatsapp}">Message Luke</a>` : html`<a class="btn quiet" href="mailto:${CONFIG.email}">Email Luke</a>`}</p>`;

const READY = [['sleep', 'How did you sleep?', ['Badly', 'Great']], ['energy', 'Energy right now', ['Empty', 'Full']], ['soreness', 'How sore are you?', ['Very sore', 'Fresh']], ['stress', 'Stress today', ['A lot', 'None']]];
const readySheet = () => html`<h2>Quick check first</h2><form data-do="setReady">${READY.map(([k, q, [l, r]]) => html`<fieldset class="scale"><legend>${q}</legend><div>${[1, 2, 3, 4, 5].map(n => html`<label><input type="radio" name="${k}" value="${n}" required><span>${n}</span></label>`)}</div><p><span>${l}</span><span>${r}</span></p></fieldset>`)}
  <button class="btn">Start training</button></form><button class="link" data-do="skipReady">Skip this</button>`;

function begin(ready) {
  const a = plan(), pos = place(a), list = targets(pos, a, ready);
  S = { id: uid(), athlete_id: me.id, assignment_id: a.id, seq: pos.finished ? pos.total : pos.seq, name: a.program.days[pos.day].name, date: today(), started_at: new Date().toISOString(), finished_at: null, ready: ready || null, note: '',
    items: list.map(({ it, t }) => ({ ex: it.ex, plan: { sets: it.sets, lo: it.lo, hi: it.hi, rir: it.rir, rest: it.rest, role: it.role }, t, left: null, sets: blank(t) })) };
  keep(); closeSheet(); render(); scrollTo(0, 0);
}
const blank = t => Array.from({ length: t.sets }, () => ({ w: t.w, r: t.hi, done: false }));
const keep = () => { if (!local.set('draft_' + me.id, S)) toast("This phone is out of space, so today's sets can't be saved."); };

/* ---------- logging a session ---------- */
function viewSession() {
  const total = S.items.reduce((n, i) => n + i.sets.length, 0), done = S.items.reduce((n, i) => n + i.sets.filter(s => s.done).length, 0), r = E.readiness(S.ready);
  return html`<div class="live"><h1>${S.name}</h1><p>${done} of ${total} sets</p><div class="meter"><i style="width:${(done / total) * 100}%"></i></div></div>
    ${r?.level === 'low' && html`<p class="card note">Rough day, so today is one set shorter and no weights go up. Showing up still counts.</p>`}
    ${S.items.map(itemCard)}
    <section class="card"><label>Anything Luke should know? (optional)<textarea rows="2" data-in="sessionNote" maxlength="600">${S.note}</textarea></label><button class="btn" data-do="finish">Finish session</button><button class="link" data-do="dropSession">Throw this session away</button></section>
    <button id="rest" class="rest" data-do="stopRest" hidden></button>`;
}
function itemCard(it, i) {
  const x = X(it.ex), t = it.t, all = it.sets.every(s => s.done), warm = it.sets.some(s => s.done) || it.plan.role !== 'main' ? [] : E.warmup(it.sets[0].w, x);
  return html`<section class="card ex ${all ? 'all' : ''}" data-i="${i}"><div class="exhead"><h2>${x.name}</h2>${it.pain && html`<span class="tag bad">Reported pain</span>`}</div>
    <p class="aim">${aim(t, x)}</p><p class="why ${t.dir}">${t.note}</p>
    ${warm.length > 0 && html`<p class="mute">Warm up: ${warm.map(w => `${w.w} lb x ${w.r}`).join(', ')}</p>`}
    <div class="sets ${x.kind}">${it.sets.map((s, k) => html`<div class="set ${s.done ? 'done' : ''}"><b>${k + 1}</b>
      ${x.kind === 'load' && html`<label><span>lb</span><input type="number" inputmode="decimal" min="0" max="2000" step="any" value="${s.w ?? ''}" data-in="setVal" data-f="w" data-k="${k}" aria-label="Set ${k + 1} weight"></label>`}
      <label><span>${unit(x)}</span><input type="number" inputmode="numeric" min="0" max="999" value="${s.r ?? ''}" data-in="setVal" data-f="r" data-k="${k}" aria-label="Set ${k + 1} ${unit(x)}"></label>
      ${x.kind === 'time' && !s.done && html`<button class="icon-btn" data-do="timer" data-k="${k}" aria-label="Time set ${k + 1}">${icon('clock')}</button>`}
      <button class="check" data-do="check" data-k="${k}" aria-pressed="${s.done}" aria-label="Set ${k + 1} done">${icon('check', 26)}</button></div>`)}</div>
    ${all && html`<fieldset class="left"><legend>${x.kind === 'time' ? 'How much longer could you have held?' : 'How many more could you have done?'}</legend><div>${(x.kind === 'time' ? ['None', 'A bit', '5 sec', '10 sec', 'Lots'] : ['0', '1', '2', '3', '4+']).map((l, n) => html`<button data-do="left" data-n="${n}" aria-pressed="${it.left === n}">${l}</button>`)}</div></fieldset>`}
    ${all && it.left !== null && !it.pain && ahead(it)}
    <div class="tools"><button data-do="how">${icon('play', 18)} How to</button><button data-do="swap">${icon('swap', 18)} Swap</button><button data-do="hurts">${icon('alert', 18)} This hurts</button></div></section>`;
}
function ahead(it) {
  const t = nextTime(it.ex, S), x = X(it.ex); if (!t) return ''; const was = used(it), to = x.kind === 'load' ? t.w : t.hi; if (!to) return '';
  return html`<div class="ahead ${to > was ? 'up' : ''}"><p>Next time</p><strong><b data-from="${was}" data-to="${to}">${to}</b> ${x.kind === 'load' ? 'lb' : unit(x)}</strong><span>${t.note}</span></div>`;
}
const redraw = i => { const el = $(`.ex[data-i="${i}"]`); if (el) el.outerHTML = html`${itemCard(S.items[i], i)}`; const n = S.items.flatMap(x => x.sets), d = n.filter(s => s.done).length; $('.live p').textContent = `${d} of ${n.length} sets`; $('.live i').style.width = (d / n.length) * 100 + '%'; };
const at = el => +el.closest('.ex').dataset.i;
const snap = (i, k) => { const c = $(`.ex[data-i="${i}"]`); if (!c) return; $$('.set', c)[k]?.classList.add('snap'); if (S.items[i].sets.every(s => s.done)) c.classList.add('closed'); navigator.vibrate?.(18); };

let restT, watchT, prize;
function rest(sec) {
  clearInterval(restT); const end = Date.now() + sec * 1000, tick = () => { const el = $('#rest'), n = Math.ceil((end - Date.now()) / 1000); if (!el) return clearInterval(restT); el.style.setProperty('--left', Math.max(0, (end - Date.now()) / 10 / sec).toFixed(1) + '%'); el.hidden = n <= 0; el.textContent = `Rest ${Math.floor(n / 60)}:${String(Math.max(0, n) % 60).padStart(2, '0')}. Tap to skip`; if (n <= 0) { clearInterval(restT); navigator.vibrate?.(200); } };
  restT = setInterval(tick, 500); tick();
}

/* ---------- progress ---------- */
function viewProgress() {
  const log = finished().sort((a, b) => a.date.localeCompare(b.date)), a = plan(), L = lib();
  const done = [...new Set(log.flatMap(s => s.items.filter(i => i.sets.some(x => x.done)).map(i => i.ex)))];
  const points = ex => log.map(s => { const i = s.items.find(z => z.ex === ex && z.t?.dir !== 'light'), v = Math.max(0, ...(i?.sets || []).filter(z => z.done).map(z => (X(ex).kind === 'load' ? E.e1rm(z.w, z.r) || 0 : +z.r || 0))); return v && { x: s.date, y: v }; }).filter(Boolean);
  if (!done.includes(lift)) lift = done.sort((p, q) => points(q).length - points(p).length)[0] || '';
  const mon = E.mondayOf(today()), weeks = Array.from({ length: 8 }, (_, n) => { const from = E.addDays(mon, (n - 7) * 7), to = E.addDays(from, 6); return { label: n === 7 ? 'Now' : nice(from, { month: 'numeric', day: 'numeric' }), done: log.filter(s => s.date >= from && s.date <= to).length, plan: a?.program.days.length || 1 }; });
  const best = Object.entries(E.bests(log, L)).sort((p, q) => q[1].date.localeCompare(p[1].date)).slice(0, 6), tests = Object.entries(TESTS).filter(([k, t]) => t.for.includes(me.path) || mine('tests').some(r => r.test === k)), x = X(lift);
  return html`<h1>Progress</h1>
    <section class="card"><h2>Your tests</h2><p>Repeat these every four weeks or so. They show what training did for you.</p>
      <ul class="tests">${tests.map(([k, t]) => { const r = mine('tests').filter(z => z.test === k).sort((p, q) => p.date.localeCompare(q.date)), f = r[0], l = r.at(-1), diff = r.length > 1 ? +(l.value - f.value).toFixed(2) : 0, good = diff && (t.better === 'up') === diff > 0;
        return html`<li><div><b>${t.name}</b><span>${!f ? 'Not tested yet' : r.length < 2 ? `${+f.value} ${t.unit} on ${nice(f.date)}` : `${+f.value} to ${+l.value} ${t.unit} since ${nice(f.date)}`}</span></div>${good ? html`<strong>${diff > 0 ? '+' : ''}${diff}</strong>` : ''}<button class="btn small quiet" data-do="addTest" data-t="${k}">Add</button></li>`; })}</ul></section>
    ${lift && html`<section class="card"><h2>${x.kind === 'load' ? 'Estimated strength' : 'Best set'}</h2><label class="pick"><span class="sr">Exercise</span><select data-ch="lift">${done.map(e => html`<option value="${e}" ${e === lift ? 'selected' : ''}>${X(e).name}</option>`)}</select></label>${lineChart(points(lift), x.kind === 'load' ? 'lb' : unit(x))}<p class="mute">${x.kind === 'load' ? 'About the most you could lift once, worked out from your sets, in pounds.' : `Most ${unit(x)} in one set.`}</p></section>`}
    <section class="card"><h2>Sessions each week</h2>${weekBars(weeks)}</section>
    ${best.length > 0 && html`<section class="card"><h2>Personal bests</h2><ul class="tests">${best.map(([e, b]) => html`<li><div><b>${X(e).name}</b><span>${nice(b.date)}</span></div><strong>${Math.round(b.v)} ${b.kind === 'load' ? 'lb' : b.kind === 'time' ? 'sec' : 'reps'}</strong></li>`)}</ul></section>`}`;
}

/* ---------- weekly check-in ---------- */
function viewCheckin() {
  const wk = E.mondayOf(today()), all = mine('checkins').sort((a, b) => b.week_of.localeCompare(a.week_of)), now = all.find(c => c.week_of === wk), v = now?.answers || {};
  return html`<h1>Weekly check-in</h1><section class="card"><h2>This week</h2><form data-do="checkin"><fieldset class="scale"><legend>How did training feel?</legend><div>${[1, 2, 3, 4, 5].map(n => html`<label><input type="radio" name="feel" value="${n}" required ${+v.feel === n ? 'checked' : ''}><span>${n}</span></label>`)}</div><p><span>Rough</span><span>Strong</span></p></fieldset>
    <label>What went well?<textarea name="win" rows="2" maxlength="600" required>${v.win || ''}</textarea></label><label>What was hard?<textarea name="hard" rows="2" maxlength="600">${v.hard || ''}</textarea></label><button class="btn">${now ? 'Update check-in' : 'Send to Luke'}</button></form>${now?.reply && html`<div class="reply"><b>Luke</b><p>${now.reply}</p></div>`}</section>
    ${all.filter(c => c !== now).slice(0, 12).map(c => html`<section class="card"><h3>Week of ${nice(c.week_of)}</h3><p>${c.answers.win}</p>${c.answers.hard && html`<p class="mute">${c.answers.hard}</p>`}${c.reply && html`<div class="reply"><b>Luke</b><p>${c.reply}</p></div>`}</section>`)}`;
}

/* ---------- me ---------- */
function viewMe() {
  const others = D.athletes.filter(a => a.id !== me.id && a.status !== 'left'), c = mine('consents').sort((a, b) => b.at?.localeCompare(a.at) || 0)[0];
  return html`<h1>${me.name}</h1>${others.length > 0 && html`<section class="card"><h2>Switch athlete</h2>${others.map(o => html`<button class="btn quiet" data-do="who" data-id="${o.id}">${o.name}</button>`)}</section>`}
    <section class="card"><h2>Talk to Luke</h2>${contact()}</section>
    <section class="card"><h2>Put this on your home screen</h2><p>On iPhone, open this page in Safari, tap Share, then Add to Home Screen. On Android, open the browser menu and tap Add to Home screen.</p></section>
    <section class="card"><h2>Your information</h2><p>Only you and Luke can see what you log.${c ? ` ${c.signer} agreed to the training terms on ${nice(c.at, { month: 'long', day: 'numeric', year: 'numeric' })}.` : ''}</p><p><a href="../privacy/">Privacy</a></p><button class="btn quiet" data-do="download">Download my records</button><button class="link" data-do="signOut">${store.live ? 'Sign out' : 'Reset the sample data'}</button></section>`;
}

/* ---------- what the buttons do ---------- */
const acts = {
  retry: enter, go: el => { view = el.dataset.v; render(); scrollTo(0, 0); }, otherEmail: () => { email = ''; draw(signIn()); },
  sendCode: async f => { const e = fields(f).email.toLowerCase(); await store.sendCode(e); email = e; draw(signIn()); $('[name=code]')?.focus(); },
  verify: async f => { await store.verify(email, fields(f).code.replace(/\D/g, '')); email = ''; await enter(); },
  signOut: async () => { const n = store.waiting().length; if (n && !(await ask(`${plural(n, 'thing')} on this phone hasn't synced yet. Sign out and lose it?`, 'Sign out', 'Stay signed in'))) return; if (me) local.del('draft_' + me.id); await store.signOut(); me = null; S = null; D = null; view = 'today'; await enter(); },
  sign: async f => { const v = fields(f), row = { id: uid(), athlete_id: me.id, version: CONFIG.waiverVersion, body: CONFIG.waiver.join('\n'), signer: v.signer, signer_role: me.under_18 ? 'guardian' : 'athlete' }; put(D.consents, { ...row, at: new Date().toISOString() }); await store.queue('consents', row); render(); },
  who: el => { local.set('who', el.dataset.id); me = D.athletes.find(a => a.id === el.dataset.id); pick(); view = 'today'; render(); },
  seen: el => { local.set('seen_' + me.id, el.dataset.at); render(); },
  begin: () => { sheet(readySheet()); }, skipReady: () => begin(null), setReady: f => begin(Object.fromEntries(new FormData(f))),
  setVal: el => { const s = S.items[at(el)].sets[+el.dataset.k], v = el.value === '' ? null : +el.value; s[el.dataset.f] = v; if (el.dataset.f === 'w') { S.items[at(el)].sets.slice(+el.dataset.k + 1).forEach((n, k) => { if (!n.done) { n.w = v; const inp = $(`[data-f=w][data-k="${+el.dataset.k + 1 + k}"]`, el.closest('.ex')); if (inp) inp.value = el.value; } }); } keep(); },
  check: el => {
    const i = at(el), it = S.items[i], k = +el.dataset.k, s = it.sets[k], x = X(it.ex);
    if (!s.done && x.kind === 'load' && !s.w) { $(`[data-f=w][data-k="${k}"]`, el.closest('.ex')).focus(); return toast('Add the weight you used'); }
    if (!s.done && !s.r) { $(`[data-f=r][data-k="${k}"]`, el.closest('.ex')).focus(); return toast(`Add your ${unit(x)}`); }
    s.done = !s.done; keep(); redraw(i); if (s.done) snap(i, k); if (s.done && it.sets.some(z => !z.done)) rest(it.plan.rest || 60);
  },
  left: el => { const i = at(el); S.items[i].left = +el.dataset.n; keep(); redraw(i); countUp($(`.ex[data-i="${i}"] .ahead`)); },
  stopRest: el => { clearInterval(restT); el.hidden = true; },
  timer: el => { const i = at(el), k = +el.dataset.k, t0 = Date.now(); clearInterval(watchT); const d = sheet(html`<div class="watch"><h2>${X(S.items[i].ex).name}</h2><output>0</output><button class="btn" value="stop">Stop and save</button></div>`), out = $('output', d); watchT = setInterval(() => { out.textContent = Math.floor((Date.now() - t0) / 1000); }, 200); d.addEventListener('close', () => clearInterval(watchT), { once: true }); $('[value=stop]', d).onclick = () => { const s = S.items[i].sets[k]; s.r = Math.max(1, Math.floor((Date.now() - t0) / 1000)); s.done = true; keep(); d.close(); redraw(i); snap(i, k); if (S.items[i].sets.some(z => !z.done)) rest(S.items[i].plan.rest || 60); }; },
  how: el => { const x = X(S.items[at(el)].ex), v = link(x.video); sheet(html`<h2>${x.name}</h2><ol class="cues">${x.cues.map(c => html`<li>${c}</li>`)}</ol>${v && html`<a class="btn quiet" href="${v}" target="_blank" rel="noopener">Watch Luke do it</a>`}`); },
  swap: el => { const i = at(el), x = X(S.items[i].ex); if (S.items[i].sets.some(s => s.done)) return toast('You already logged sets here. Finish this one first.'); sheet(html`<h2>Swap ${x.name.toLowerCase()}</h2><p>These train the same thing.</p><div class="stack">${x.swap.map(s => html`<button class="btn quiet" data-do="doSwap" data-i="${i}" data-to="${s}">${X(s).name}<small>${X(s).gear === 'none' ? 'No equipment' : X(s).gear}</small></button>`)}</div>`); },
  doSwap: el => {
    const i = +el.dataset.i, it = S.items[i], x = X(el.dataset.to), was = X(it.ex), a = plan(), pos = place(a), p = { ...it.plan };
    if (x.kind !== was.kind) Object.assign(p, x.kind === 'time' ? { lo: 20, hi: 30 } : x.power ? { lo: 3, hi: 4 } : was.kind === 'time' ? { lo: 8, hi: 10 } : {});
    if (x.max) { p.hi = Math.min(p.hi, x.max); p.lo = Math.min(p.lo, p.hi); }
    const t = E.prescribe({ ...p, ex: el.dataset.to }, x, E.historyOf(finished(), el.dataset.to), ctxFor(el.dataset.to, pos, E.readiness(S.ready)));
    S.items[i] = { ex: el.dataset.to, from: it.from || it.ex, plan: p, t, left: null, sets: blank(t) }; keep(); closeSheet(); redraw(i);
  },
  hurts: el => { const i = at(el); sheet(html`<h2>Stop this one</h2><p>Where does it hurt? Luke will see this and get back to you.</p><div class="chips">${AREAS.map(a => html`<button data-do="pain" data-i="${i}" data-a="${a}">${a}</button>`)}</div><p class="mute">If it's sharp, swelling, or you feel dizzy or have chest pain, stop training and get medical help now.</p>`); },
  pain: async el => { const i = +el.dataset.i, it = S.items[i]; it.pain = true; it.area = el.dataset.a; keep(); const f = { id: S.id + '_' + it.ex, athlete_id: me.id, area: it.area, ex: it.ex, session_id: S.id, created_at: new Date().toISOString() }; put(D.flags, { ...f, resolved_at: null }); redraw(i); const left = X(it.ex).swap; sheet(html`<h2>Luke will see that</h2><p>Leave this exercise for today.${left.length ? ' You can swap it if something else feels fine.' : ''}</p><button class="btn" data-do="closeSheet">Back to my session</button>`); await store.queue('flags', f); },
  sessionNote: el => { S.note = el.value; keep(); },
  dropSession: async () => { if (!(await ask('Throw this session away? The sets you logged today will be gone.', 'Throw it away'))) return; local.del('draft_' + me.id); S = null; render(); },
  finish: async () => {
    const sets = S.items.flatMap(i => i.sets), done = sets.filter(s => s.done).length; if (!done) return toast('Check off at least one set first');
    if (done < sets.length && !(await ask(`${plural(sets.length - done, 'set')} left. Finish anyway?`, 'Finish now', 'Keep going'))) return;
    const row = { ...S, finished_at: new Date().toISOString(), items: S.items.map(({ plan: _p, ...i }) => i) }, best = E.newBests(row, finished(), lib());
    put(D.sessions, row); await store.queue('sessions', row); local.del('draft_' + me.id); clearInterval(restT); S = null; view = 'today'; render(); scrollTo(0, 0);
    const mins = Math.round((new Date(row.finished_at) - new Date(row.started_at)) / 6e4);
    const up = row.items.filter(i => !i.pain).map(i => ({ i, was: used(i), t: nextTime(i.ex, row), load: X(i.ex).kind === 'load' })).map(z => ({ ...z, to: z.load ? z.t?.w : z.t?.hi })).filter(z => z.was && z.to > z.was && z.t.dir === 'up').slice(0, 4);
    const [top, ...more] = best, say = b => b.kind === 'load' ? 'lb' : b.kind === 'time' ? 'seconds' : 'reps'; prize = top && { name: X(top.ex).name, value: Math.round(top.v), unit: say(top), small: `${top.kind === 'load' ? 'Estimated strength, up' : 'Up'} from ${Math.round(top.was)}`, date: nice(row.date, { month: 'long', day: 'numeric', year: 'numeric' }) };
    const d = sheet(html`<div class="rays" aria-hidden="true"></div><h2>${top ? 'New personal best' : 'Session done'}</h2>
      ${top ? html`<div class="big"><strong><b data-from="${Math.round(top.was)}" data-to="${prize.value}">${prize.value}</b> <small>${prize.unit}</small></strong><h3>${prize.name}</h3><p>${prize.small} ${say(top)}</p></div>` : html`<div class="big"><strong><b data-from="0" data-to="${done}">${done}</b> <small>${done === 1 ? 'set' : 'sets'}</small></strong></div>`}
      ${more.map(b => html`<p class="pr"><b>${X(b.ex).name}</b><span>${Math.round(b.was)} to <b data-from="${Math.round(b.was)}" data-to="${Math.round(b.v)}">${Math.round(b.v)}</b> ${say(b)}</span></p>`)}
      ${up.length > 0 && html`<div class="ups"><h3>Going up next time</h3>${up.map(z => html`<p><span>${X(z.i.ex).name}</span><b>${z.was} to <i data-from="${z.was}" data-to="${z.to}">${z.to}</i>${z.load ? ' lb' : ''}</b></p>`)}</div>`}
      <p>${plural(done, 'set')}${mins > 4 && mins < 300 ? ` in ${mins} minutes` : ''}. Your next targets are already set from what you did today.</p>${store.live && store.waiting().length ? html`<p>Saved on this phone. It will sync when you have a signal.</p>` : ''}
      <div class="stack">${top && !me.under_18 && html`<button class="btn" data-do="shareBest">Share it</button>`}<button class="btn ${top && !me.under_18 ? 'quiet' : ''}" data-do="closeSheet">Done</button></div>`, top ? 'moment gold' : 'moment');
    countUp(d); navigator.vibrate?.(top ? [30, 60, 30, 60, 90] : 40);
  },
  shareBest: async () => { if ((await share(await bestCard(prize))) === 'saved') toast('Saved to your downloads'); },
  lift: el => { lift = el.value; render(); },
  addTest: el => { const t = TESTS[el.dataset.t]; sheet(html`<h2>${t.name}</h2><form data-do="saveTest"><input type="hidden" name="test" value="${el.dataset.t}"><label>Result (${t.unit})<input name="value" type="number" step="any" min="0" max="9999" inputmode="decimal" required></label><label>Date<input name="date" type="date" value="${today()}" max="${today()}" required></label><button class="btn">Save</button></form>`); },
  saveTest: async f => { const v = fields(f), row = { id: uid(), athlete_id: me.id, test: v.test, value: +v.value, date: v.date, note: '' }; put(D.tests, row); closeSheet(); render(); await store.queue('tests', row); toast('Saved'); },
  checkin: async f => { const v = fields(f), wk = E.mondayOf(today()), row = { id: me.id + '_' + wk, athlete_id: me.id, week_of: wk, answers: { feel: +new FormData(f).get('feel'), win: v.win, hard: v.hard } }; put(D.checkins, { reply: '', replied_at: null, created_at: new Date().toISOString(), ...row }); await store.queue('checkins', row); render(); toast('Sent to Luke'); },
  download: () => { const out = Object.fromEntries(['sessions', 'tests', 'checkins', 'consents'].map(t => [t, mine(t)])), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ athlete: me.name, ...out }, null, 2)], { type: 'application/json' })); a.download = 'my-training.json'; a.click(); },
};
