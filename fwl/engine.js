// Training engine. Pure functions, no network, no page code, so it can be tested on its own.
// Run the tests with:  node --test

export const DAY = 864e5;
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = k => { const [y, m, d] = String(k).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
export const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const mondayOf = k => { const d = parseDay(k); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); };

const num = v => (v === '' || v == null || !Number.isFinite(+v) ? null : +v);
const down = (w, inc) => Math.max(0, Math.floor(w / inc + 1e-9) * inc);
const near = (w, inc) => Math.max(0, Math.round(w / inc) * inc);

/* ---------- strength estimate ---------- */
// Epley, counting reps left in the tank. Sets over 12 total reps are too rough to compare, so they return null.
export function e1rm(w, reps, left = 0) {
  w = num(w); reps = num(reps); left = num(left) ?? 0;
  if (!w || !reps || reps + left > 12) return null;
  return reps + left <= 1 ? w : w * (1 + (reps + left) / 30);
}

/* ---------- ready check ---------- */
// Each answer is 1 to 5, and 5 is always the good end.
export function readiness(a) {
  if (!a) return null;
  const parts = [['sleep', .3], ['energy', .25], ['soreness', .25], ['stress', .2]].filter(([k]) => num(a[k]));
  if (!parts.length) return null;
  const total = parts.reduce((s, [, w]) => s + w, 0);
  const score = Math.round(parts.reduce((s, [k, w]) => s + (Math.min(5, Math.max(1, +a[k])) - 1) / 4 * 100 * w, 0) / total);
  return { score, level: score >= 65 ? 'good' : score >= 45 ? 'ok' : 'low' };
}

/* ---------- where the athlete is in the program ---------- */
// Counts finished sessions and not calendar days, so a missed day never leaves a hole.
export function position(program, doneSeqs, startDate, today = dayKey()) {
  const perWeek = program.days.length, total = perWeek * program.weeks;
  const done = new Set(doneSeqs.map(Number));
  let seq = 0; while (done.has(seq) && seq < total) seq++;
  const finished = seq >= total;
  const at = Math.min(seq, total - 1);
  const week = Math.floor(at / perWeek) + 1;
  const elapsed = startDate ? Math.max(0, daysBetween(startDate, today)) : 0;
  const expected = Math.min(total, Math.floor(elapsed / 7 * perWeek));
  return { seq, week, day: at % perWeek, total, count: done.size, finished, behind: Math.max(0, expected - done.size),
    phase: phaseOf(program, week), light: (program.lightWeeks || []).includes(week) };
}
export const phaseOf = (program, week) => (program.phases || []).find(p => week >= p.from && week <= p.to) || null;

// The plan for one item after the phase has set its sets and reps.
export function planItem(item, phase) {
  const s = phase?.scheme?.[item.role] || {};
  const rirLast = s.rir ?? item.rir ?? 2;
  return { ...item, ...s, rir: rirLast };
}

/* ---------- history for one exercise, newest first ---------- */
export function historyOf(sessions, ex) {
  return sessions.filter(s => s.finished_at).map(s => {
    const it = (s.items || []).find(i => i.ex === ex && ((i.sets || []).some(x => x.done) || i.pain));
    return it && { date: s.date, at: s.finished_at, sets: (it.sets || []).filter(x => x.done), planned: it.t?.sets ?? (it.sets || []).length, t: it.t || {}, left: num(it.left), pain: !!it.pain };
  }).filter(Boolean).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at));
}
// The weight most sets used. A tie goes to the lighter one, because it is the one they finished with.
function workingWeight(h) {
  const c = {}; h.sets.forEach(s => { const w = num(s.w); if (w) c[w] = (c[w] || 0) + 1; });
  const e = Object.entries(c).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return e.length ? +e[0][0] : null;
}
const missed = h => h.sets.length < h.planned || h.sets.some(s => (num(s.r) ?? 0) < (h.t.lo ?? 0));

/* ---------- the next target ---------- */
// ctx: { level: 'good'|'ok'|'low', youth, light, override: {w}, today }
export function prescribe(item, exercise, history, ctx = {}) {
  const youth = !!ctx.youth, inc = exercise.inc || 5, today = ctx.today || dayKey();
  const rir = youth ? Math.max(2, item.rir ?? 2) : item.rir ?? 2;
  const kind = exercise.kind || 'load';
  let sets = item.sets;
  if (ctx.light) sets = Math.max(1, Math.ceil(sets * .6));
  else if (ctx.level === 'low') sets = Math.max(1, sets - 1);
  const out = (dir, note, x = {}) => ({ w: null, lo: item.lo, hi: item.hi, base: item.hi, sets, rir, dir, note, ...x });

  const h = history.filter(x => x.sets.length);
  const painLast = history[0]?.pain;

  if (kind === 'load' && num(ctx.override?.w)) return out('coach', ctx.override.note || 'Luke picked this weight for you.', { w: +ctx.override.w });
  if (!h.length) return out('new', kind === 'load'
    ? `First time. Pick a weight you could lift about ${item.hi + rir} times, then stop at ${item.hi}.`
    : 'First time. Stop while it still looks clean.');

  // A light week is a rest, not a step back. Targets build on the last full session, so the lighter sets never drag them down.
  const full = h.filter(x => x.t.dir !== 'light'), prior = full.length ? full : h;
  const last = prior[0], gap = daysBetween(h[0].date, today);
  if (kind === 'load') return load(); return count();

  function load() {
    const base = workingWeight(last);
    if (!base) return out('new', `Pick a weight you could lift about ${item.hi + rir} times.`);
    const at = (f, dir, note) => out(dir, note, { w: Math.max(inc, down(base * f, inc)) });
    if (painLast) return at(.9, 'care', 'This hurt last time, so start lighter. If it hurts again, stop and swap it.');
    if (gap >= 28) return at(.8, 'return', `It's been ${Math.floor(gap / 7)} weeks. Start lighter and build back.`);
    if (gap >= 14) return at(.9, 'return', "It's been a couple of weeks, so this one is lighter.");
    if (ctx.light) return at(.9, 'light', 'Light week. Move well and leave fresh.');

    // A new phase with new reps: work out the weight from the strength estimate, with a cap on the jump.
    const t = last.t;
    if (t.hi && ((t.base ?? t.hi) !== item.hi || t.lo !== item.lo)) {
      const best = Math.max(0, ...last.sets.map(s => e1rm(s.w, s.r, last.left ?? 0) || 0));
      let w = best ? best / (1 + (item.hi + rir) / 30) : base * (item.hi < t.hi ? 1.05 : .9);
      w = Math.max(base * .7, Math.min(w, base * (youth ? 1.05 : 1.15)));
      return out('phase', `New phase: ${item.lo} to ${item.hi} reps.`, { w: Math.max(inc, down(w, inc)) });
    }
    if (prior[1] && missed(last) && missed(prior[1]) && workingWeight(prior[1]) >= base * .97) return at(.9, 'reset', 'Stuck twice here. Drop back, then build past it.');
    if (missed(last)) return out('hold', `Same weight. Get every set to ${item.lo} first.`, { w: base });

    const topped = last.sets.length >= last.planned && last.sets.every(s => num(s.r) >= item.hi);
    if (!topped) return out('hold', 'Same weight. Try for one more rep per set.', { w: base });
    if (last.left == null) return out('hold', 'Same weight. Tell us how hard it felt so we know when to go up.', { w: base });
    if (last.left < rir) return out('hold', 'Same weight. Make it look easier before going up.', { w: base });
    if (ctx.level === 'low' || ctx.level === 'ok') return out('hold', 'You earned more weight. Take it on a day you feel better.', { w: base });

    const cap = base * (youth ? .05 : .1), step = Math.min(exercise.step || inc, cap);
    const up = near(base, inc) + down(step, inc);
    if (up > base) return out('up', `Up ${+(up - base).toFixed(1)} lb. You had reps to spare.`, { w: up });
    // The next plate would be too big a jump, so earn it with reps first.
    if (Math.max(...last.sets.map(s => num(s.r))) >= item.hi + 4)
      return youth ? out('hold', 'Ready for more. Ask Luke about the next weight.', { w: base }) : out('up', `Up ${inc} lb. You earned it with extra reps.`, { w: base + inc });
    return out('reps', `Same weight, up to ${item.hi + 4} reps. The next size up is a big jump.`, { w: base, hi: item.hi + 4 });
  }

  // Bodyweight reps and timed holds
  function count() {
    const secs = kind === 'time', unit = secs ? 'seconds' : 'reps', add = secs ? 5 : 2, limit = item.max || (secs ? 90 : Math.max(20, item.hi));
    const samePlan = last.t.base === undefined || last.t.base === item.hi;
    let lo = samePlan && last.t.lo ? last.t.lo : item.lo, hi = samePlan && last.t.hi ? last.t.hi : item.hi;
    const go = (dir, note, l = lo, u = hi) => out(dir, note, { lo: l, hi: Math.max(l, u) });
    const back = f => [Math.max(1, Math.round(lo * f)), Math.max(1, Math.round(hi * f))];
    if (painLast) return go('care', 'This hurt last time, so do less. If it hurts again, stop and swap it.', ...back(.7));
    if (gap >= 28) return go('return', `It's been ${Math.floor(gap / 7)} weeks. Start with less and build back.`, ...back(.7));
    if (gap >= 14) return go('return', "It's been a couple of weeks, so this one is shorter.", ...back(.85));
    if (ctx.light) return go('light', 'Light week. Move well and leave fresh.', ...back(.8));
    if (prior[1] && missed(last) && missed(prior[1])) return go('reset', 'Stuck twice here. Drop back, then build past it.', ...back(.85));
    const topped = last.sets.length >= last.planned && last.sets.every(s => num(s.r) >= hi);
    if (!topped) return go('hold', secs ? 'Same time. Hold it cleaner.' : 'Same target. Try for one more rep per set.');
    if (last.left != null && last.left < (youth ? 2 : 1)) return go('hold', 'Same target. Make it look easier first.');
    if (ctx.level === 'low' || ctx.level === 'ok') return go('hold', 'You earned more. Take it on a day you feel better.');
    if (hi >= limit) return go('hold', 'You own this one. Ask Luke for a harder version.');
    return go('up', `Up ${add} ${unit}.`, Math.min(limit, lo + add), Math.min(limit, hi + add));
  }
}

/* ---------- warm-up ramp ---------- */
export function warmup(w, exercise) {
  if (!w || (exercise.kind || 'load') !== 'load' || w < 60) return [];
  const seen = new Set([w]);
  return [[.5, 8], [.7, 5], [.85, 2]].map(([f, r]) => ({ w: near(w * f, 5), r })).filter(s => s.w >= 20 && !seen.has(s.w) && seen.add(s.w));
}

/* ---------- personal bests ---------- */
export function bests(sessions, exercises) {
  const out = {};
  sessions.filter(s => s.finished_at).sort((a, b) => a.date.localeCompare(b.date)).forEach(s => (s.items || []).forEach(i => {
    const kind = exercises[i.ex]?.kind || 'load';
    const v = Math.max(0, ...(i.sets || []).filter(x => x.done).map(x => kind === 'load' ? e1rm(x.w, x.r) || 0 : num(x.r) || 0));
    if (v > 0 && (!out[i.ex] || v > out[i.ex].v)) out[i.ex] = { v, date: s.date, kind };
  }));
  return out;
}
export function newBests(session, earlier, exercises) {
  const before = bests(earlier, exercises), now = bests([{ ...session, finished_at: session.finished_at || 'now' }], exercises);
  return Object.entries(now).filter(([ex, b]) => before[ex] && b.v > before[ex].v * 1.005).map(([ex, b]) => ({ ex, kind: b.kind, v: b.v, was: before[ex].v }));
}

/* ---------- how an athlete is doing, in words Luke can act on ---------- */
export function status(a, today = dayKey()) {
  // a: { athlete, assignment, sessions, flags }
  const { athlete, assignment, sessions = [], flags = [] } = a;
  if (athlete.status !== 'active') return { level: 'off', why: athlete.status === 'paused' ? 'Paused' : 'Left' };
  const open = flags.filter(f => !f.resolved_at);
  if (open.length) return { level: 'needs', why: `Reported pain: ${open[0].area || 'no area given'}` };
  if (!assignment) return { level: 'needs', why: 'No program yet' };
  if (daysBetween(today, assignment.start_date) > 0) return { level: 'new', why: 'Starts soon' };
  const fin = sessions.filter(s => s.finished_at).sort((x, y) => y.date.localeCompare(x.date));
  const quiet = daysBetween(fin[0] && fin[0].date > assignment.start_date ? fin[0].date : assignment.start_date, today);
  if (!fin.length) return quiet >= 5 ? { level: 'needs', why: `Hasn't started, ${quiet} days in` } : { level: 'new', why: 'Just started' };
  if (quiet >= 10) return { level: 'needs', why: `No session in ${quiet} days` };
  const rate = adherence(sessions, assignment, 14, today);
  if (quiet >= 6) return { level: 'slip', why: `No session in ${quiet} days` };
  if (rate != null && rate < 60) return { level: 'slip', why: `${rate}% of planned sessions in 2 weeks` };
  return { level: 'good', why: rate == null ? 'On track' : `${Math.min(100, rate)}% of planned sessions` };
}
// Percent of planned sessions done over the last n days. Null in the first week, when there is nothing fair to say.
export function adherence(sessions, assignment, n = 28, today = dayKey()) {
  if (!assignment) return null;
  const from = [addDays(today, -n), assignment.start_date].sort().pop(), span = daysBetween(from, today);
  if (span < 7) return null;
  const plan = Math.max(1, Math.floor(span / 7 * assignment.program.days.length));
  const done = new Set(sessions.filter(s => s.finished_at && s.date >= from && s.date <= today).map(s => s.id)).size;
  return Math.round(done / plan * 100);
}
