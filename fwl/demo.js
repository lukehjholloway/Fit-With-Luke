// Sample athletes and leads for the demo. None of these people are real.
import { PROGRAMS } from './library.js';
import { dayKey, addDays, mondayOf, planItem, phaseOf, prescribe, historyOf, position } from './engine.js';
import { EXERCISES } from './library.js';

export function seed() {
  const today = dayKey(), ago = n => addDays(today, -n), iso = (n, h = 17) => new Date(Date.now() - n * 864e5 - (17 - h) * 36e5).toISOString();
  let c = 0; const id = p => `${p}-${++c}`;
  const d = { athletes: [], assignments: [], sessions: [], overrides: [], checkins: [], tests: [], flags: [], consents: [], exercises: [], leads: [], programs: [], coach_notes: [] };
  d.programs = Object.entries(PROGRAMS).map(([k, p]) => ({ id: k, data: p, archived: false }));
  const START = { 'goblet-squat': 35, 'split-squat': 20, 'rdl': 65, 'back-squat': 155, 'single-leg-rdl': 30, 'db-bench': 50, 'row': 50, 'db-press': 30, 'trap-deadlift': 205, 'reverse-lunge': 30, 'step-up': 20 };

  function athlete(name, path, prog, daysIn, skip, o = {}) {
    const a = { id: id('a'), created_at: iso(daysIn), email: name.toLowerCase().replace(/\W+/g, '.') + '@example.com', name, path, group_name: '', under_18: false, status: 'active', event_name: '', event_on: null, plan_name: '', price: null, renews_on: null, pay_status: 'paid', user_id: 'x', ...o.a };
    d.athletes.push(a); d.consents.push({ id: id('c'), athlete_id: a.id, version: 'sample', body: 'Sample agreement', signer: o.signer || name, signer_role: a.under_18 ? 'guardian' : 'athlete', at: iso(daysIn) });
    if (!prog) return a;
    const p = PROGRAMS[prog], as = { id: id('g'), athlete_id: a.id, program: p, start_date: ago(daysIn), active: true, created_at: iso(daysIn) }; d.assignments.push(as);
    const mine = [], gap = 7 / p.days.length; let seq = 0;
    for (let n = 0; Math.round(n * gap) < daysIn - (o.quiet || 0); n++) {
      if (skip(n)) continue; const date = addDays(as.start_date, Math.round(n * gap)); if (date >= today) break;
      const pos = position(p, mine.map(s => s.seq), as.start_date, date), phase = phaseOf(p, pos.week), lvl = n % 7 === 4 ? 'ok' : 'good';
      const items = p.days[pos.day].items.map((raw, i) => { const it = planItem(raw, phase), x = EXERCISES[it.ex], t = prescribe(it, x, historyOf(mine, it.ex), { today: date, level: lvl, youth: a.under_18, light: pos.light }), w = x.kind === 'load' ? t.w ?? START[it.ex] ?? 25 : null, tough = (n + i) % 4 === 3;
        return { ex: it.ex, left: tough ? 1 : 3, t, sets: Array.from({ length: t.sets }, (_, k) => ({ w, r: tough && k === t.sets - 1 ? Math.max(t.lo, t.hi - 1) : t.hi, done: true })) }; });
      const s = { id: id('s'), athlete_id: a.id, assignment_id: as.id, seq: seq++, name: p.days[pos.day].name, date, started_at: date + 'T16:00:00Z', finished_at: date + 'T17:00:00Z', ready: { sleep: 4, energy: lvl === 'ok' ? 2 : 4, soreness: lvl === 'ok' ? 2 : 4, stress: 4 }, items, note: '' };
      mine.push(s); d.sessions.push(s);
    }
    return a;
  }
  const never = () => false, test = (a, t, v0, v1, n0, n1) => d.tests.push({ id: id('t'), athlete_id: a.id, test: t, value: v0, date: ago(n0), note: '' }, { id: id('t'), athlete_id: a.id, test: t, value: v1, date: ago(n1), note: '' });

  const kiana = athlete('Kiana Sample', 'dancers', 'dance-strength', 36, never, { a: { group_name: 'Winter dance group', event_name: 'Spring show', event_on: addDays(today, 47), plan_name: 'Dance group', renews_on: addDays(today, 9) } });
  const marcus = athlete('Marcus Sample', 'athletes', 'athlete-power', 24, never, { a: { event_name: 'Spring camp', event_on: addDays(today, 61), plan_name: '1-on-1', renews_on: addDays(today, 3) } });
  const tia = athlete('Tia Sample', 'dancers', 'dance-strength', 36, n => n % 3 === 1, { quiet: 11, a: { group_name: 'Winter dance group', plan_name: 'Dance group', pay_status: 'due', renews_on: ago(2) } });
  const jonah = athlete('Jonah Sample', 'athletes', 'athlete-power', 20, n => n % 4 === 3, { signer: 'Parent Sample', a: { under_18: true, plan_name: 'Athlete online', renews_on: addDays(today, 16) } });
  const ruth = athlete('Ruth Sample', 'everyone', 'general-strength', 30, n => n % 2 === 1, { quiet: 6, a: { plan_name: 'Online', renews_on: addDays(today, 21) } });
  athlete('Noa Sample', 'dancers', null, 1, never, { a: { group_name: 'Winter dance group', plan_name: 'Dance group' } });

  test(kiana, 'low-hold', 24, 51, 34, 4); test(kiana, 'broad-jump', 58, 63, 34, 4); test(marcus, 'vertical', 27.5, 29, 22, 3); test(marcus, 'sprint-10', 1.78, 1.72, 22, 3);
  d.flags.push({ id: id('f'), athlete_id: marcus.id, area: 'Knee', ex: 'reverse-lunge', session_id: null, created_at: iso(1), resolved_at: null });
  const wk = mondayOf(today), chk = (a, w, ans, reply) => d.checkins.push({ id: a.id + '_' + w, athlete_id: a.id, week_of: w, answers: ans, created_at: iso(reply ? 8 : 1), reply: reply || '', replied_at: reply ? iso(7) : null });
  chk(kiana, addDays(wk, -7), { feel: 4, win: 'Held low through the whole second verse.', hard: 'Split squats on tired legs.' }, 'That second verse is the goal. Same weight on split squats this week, and own the bottom.');
  chk(kiana, wk, { feel: 5, win: 'My director noticed my levels.', hard: 'Nothing big. Sleep was short on Tuesday.' });
  chk(jonah, wk, { feel: 3, win: 'Hit all my jumps clean.', hard: 'Practice ran late twice.' });
  d.coach_notes.push({ athlete_id: kiana.id, body: 'Loves clear numbers. Ask how rehearsals are going.' });

  const lead = (name, path, goal, stage, days, next, o = {}) => d.leads.push({ id: id('l'), created_at: iso(days, 12), name, email: name.toLowerCase().replace(/\W+/g, '.') + '@example.com', phone: '', phone_ok: false, path, goal, training_for: 'me', message: '', source: {}, consent_text: 'Sample', stage, next_on: next, contacted_at: stage === 'new' ? null : iso(days - 1), notes: '', ...o });
  lead('Leilani Sample', 'dancers', 'Hold lower levels for longer', 'new', 0, today, { source: { utm_source: 'instagram' }, message: 'I dance twice a week and my legs give out halfway.' });
  lead('Andre Sample', 'athletes', 'Get faster', 'new', 0, today, { training_for: 'child', message: 'My son plays JV football.' });
  lead('Sofia Sample', 'dancers', 'Get ready for a show', 'contacted', 3, ago(1), { source: { utm_source: 'instagram' } });
  lead('Ben Sample', 'everyone', 'Get back in shape', 'call', 5, addDays(today, 1));
  lead('Mele Sample', 'dancers', 'Stop my knees from hurting', 'later', 12, addDays(today, 14));
  return d;
}
