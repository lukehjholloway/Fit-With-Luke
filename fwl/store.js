// Where data comes from. Two versions with the same functions:
//   LiveStore  talks to Luke's Supabase, and keeps a copy on the phone so a gym with no signal loses nothing.
//   DemoStore  runs on sample data in the browser until config.js is filled in.
import { CONFIG } from './config.js';

export const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
export const isLive = () => !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);
const KEYS = { coach_notes: 'athlete_id' };
const keyOf = t => KEYS[t] || 'id';
const box = (() => { try { localStorage.setItem('fwl_t', '1'); localStorage.removeItem('fwl_t'); return localStorage; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();
export const local = { get: (k, d) => { try { return JSON.parse(box.getItem('fwl_' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { box.setItem('fwl_' + k, JSON.stringify(v)); return true; } catch { return false; } }, del: k => box.removeItem('fwl_' + k) };

const ATHLETE = ['athletes', 'assignments', 'sessions', 'overrides', 'checkins', 'tests', 'flags', 'consents', 'exercises'];
const COACH = [...ATHLETE, 'leads', 'programs', 'coach_notes'];

export class LiveStore {
  constructor(lib, fetchFn, storage = box) {
    this.live = true; this.listeners = new Set(); this.storage = storage;
    this.db = lib.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fwl_login', storage }, ...(fetchFn && { global: { fetch: fetchFn } }) });
  }
  // With no signal the login can't renew itself, which can take half a minute to fail. The saved login opens the saved copy meanwhile.
  async user() {
    const saved = () => { try { return JSON.parse(this.storage.getItem('fwl_login'))?.user || null; } catch { return null; } };
    const live = this.db.auth.getSession().then(r => r.data.session?.user || (r.error && /fetch|network/i.test(r.error.message + r.error.name) ? saved() : null), saved);
    this.me = globalThis.navigator?.onLine === false && saved() ? saved() : (await Promise.race([live, new Promise(r => setTimeout(() => r(saved()), 3000))])) || (await live);
    return this.me;
  }
  cached() { const c = this.me && local.get('cache_' + this.me.id); return c ? this.withWaiting(c) : null; }
  async sendCode(email) { const { error } = await this.db.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }); if (error) throw friendly(error); }
  async verify(email, code) { const { data, error } = await this.db.auth.verifyOtp({ email, token: code, type: 'email' }); if (error) throw friendly(error); this.me = data.user; }
  async signOut() { const id = this.me?.id; await this.db.auth.signOut().catch(() => {}); if (id) ['cache_', 'out_'].forEach(k => local.del(k + id)); this.me = null; }

  async isCoach() { const { data, error } = await this.db.rpc('is_coach'); if (error) throw friendly(error); return !!data; }
  async all(table) {
    const rows = [], size = 1000;                           // Supabase answers with at most 1000 rows at a time
    for (let from = 0; ; from += size) {
      const { data, error } = await this.db.from(table).select('*').order(keyOf(table)).range(from, from + size - 1);
      if (error) throw friendly(error); rows.push(...data); if (data.length < size) return rows;
    }
  }
  async load(role) {
    const cacheKey = 'cache_' + this.me.id;
    try {
      if (role === 'athlete') await this.db.rpc('claim_invites');
      await this.flush();
      const names = role === 'coach' ? COACH : ATHLETE, parts = await Promise.all(names.map(t => this.all(t)));
      const data = Object.fromEntries(names.map((t, i) => [t, parts[i]]));
      if (role === 'athlete') local.set(cacheKey, data);      // Luke's page is never stored on the device
      this.stale = false; return this.withWaiting(data);
    } catch (e) {
      const saved = role === 'athlete' && local.get(cacheKey);
      if (saved && e.offline) { this.stale = true; return this.withWaiting(saved); }
      throw e;
    }
  }
  // Anything still waiting on this phone is laid over what the server sent.
  withWaiting(data) { for (const { table, row } of this.waiting()) if (data[table]) put(data[table], row, keyOf(table)); return data; }

  /* ----- saving from an athlete's phone: written here first, sent when there is a signal ----- */
  waiting() { return this.me ? local.get('out_' + this.me.id, []) : []; }
  queue(table, row) {
    const list = this.waiting().filter(x => !(x.table === table && x.row.id === row.id)); list.push({ table, row });
    if (!local.set('out_' + this.me.id, list)) throw new Error("This phone is out of space, so it can't save. Free some up and try again.");
    const cached = local.get('cache_' + this.me.id); if (cached?.[table]) { put(cached[table], row, 'id'); local.set('cache_' + this.me.id, cached); }
    this.tell(); return Promise.resolve(this.sending).then(() => this.flush());
  }
  flush() { return this.sending ||= this._flush().finally(() => { this.sending = null; this.tell(); }); }
  async _flush() {
    this.problem = '';
    for (const item of this.waiting()) {
      const addOnly = ['tests', 'flags', 'consents'].includes(item.table);
      const { error } = await this.db.from(item.table).upsert(item.row, { onConflict: 'id', ignoreDuplicates: addOnly });
      if (error) { const e = friendly(error); if (e.offline) return; this.problem = e.message; continue; }  // keep it, and say so
      const now = this.waiting(), i = now.findIndex(x => x.table === item.table && x.row.id === item.row.id);
      if (i >= 0 && JSON.stringify(now[i].row) === JSON.stringify(item.row)) { now.splice(i, 1); local.set('out_' + this.me.id, now); }
    }
  }
  onChange(fn) { this.listeners.add(fn); } tell() { this.listeners.forEach(f => f()); }

  /* ----- saving from Luke's page: straight to the server, and an error is shown ----- */
  async save(table, row) { const { error } = await this.db.from(table).upsert(row, { onConflict: keyOf(table) }); if (error) throw friendly(error); return row; }
  async remove(table, id) { const { error } = await this.db.from(table).delete().eq(keyOf(table), id); if (error) throw friendly(error); }
}

export function put(list, row, key = 'id') { const i = list.findIndex(r => r[key] === row[key]); if (i >= 0) list[i] = { ...list[i], ...row }; else list.push(row); return list; }
function friendly(e) {
  const m = String(e.message || e), x = new Error(m);
  if (/fetch|network|load failed|timed? ?out/i.test(m) || e.status === 0) { x.offline = true; x.message = 'No connection right now.'; }
  else if (/expired|invalid.*token|token.*invalid/i.test(m)) x.message = "That code didn't work. Check it, or send a new one.";
  else if (/rate limit|security purposes|after \d+ seconds/i.test(m)) x.message = 'Too many codes sent. Wait a minute, then try again.';
  else if (/row-level security|permission denied/i.test(m)) x.message = "This account can't save that. Ask Luke to check your membership.";
  else if (/duplicate key.*athletes/i.test(m)) x.message = 'Someone with that name and email is already on your list.';
  return x;
}

export class DemoStore {
  constructor(seed) { this.live = false; this.seed = seed; this.me = { id: 'demo', email: 'sample@example.com' }; }
  async user() { return this.me; } cached() { return null; } async isCoach() { return true; } onChange() {} waiting() { return []; } async flush() {}
  async load() { this.data ||= local.get('demo_v1') || this.seed(); return this.data; }
  keep() { local.set('demo_v1', this.data); }
  async queue(t, row) { return this.save(t, row); }
  async save(t, row) { await this.load(); put(this.data[t] ||= [], row, keyOf(t)); this.keep(); return row; }
  async remove(t, id) { await this.load(); this.data[t] = this.data[t].filter(r => r[keyOf(t)] !== id); if (t === 'athletes') for (const k of ATHLETE) if (k !== 'athletes') this.data[k] = this.data[k].filter(r => r.athlete_id !== id); this.keep(); }
  async signOut() { local.del('demo_v1'); this.data = null; }
}

export async function openStore() {
  if (isLive()) return new LiveStore(globalThis.supabase);
  const { seed } = await import('./demo.js'); return new DemoStore(seed);
}

// The public form. It keeps the lead on the visitor's device until it is really saved, so nobody is lost to a bad signal.
export async function sendLead(lead, fetchFn = fetch) {
  if (!isLive()) return { demo: true };
  const r = await fetchFn(CONFIG.supabaseUrl + '/rest/v1/rpc/submit_lead', { method: 'POST', headers: { apikey: CONFIG.supabaseKey, Authorization: 'Bearer ' + CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ lead }) });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw Object.assign(new Error(e.message || 'failed'), { field: ['name', 'email', 'consent'].includes(e.message) ? e.message : '' }); }
  return { ok: true };
}
