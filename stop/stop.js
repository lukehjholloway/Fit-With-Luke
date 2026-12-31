import { CONFIG } from '../fwl/config.js';
const t = new URLSearchParams(location.search).get('t') || '', b = document.querySelector('#stop'), m = document.querySelector('#msg');
const write = `Email ${CONFIG.email} and Luke will take you off by hand.`;
if (!/^[0-9a-f-]{36}$/i.test(t)) { m.textContent = 'This link is missing a piece. ' + write; b.remove(); }
b.addEventListener('click', async () => {
  b.disabled = true;
  try {
    const r = await fetch(CONFIG.supabaseUrl + '/rest/v1/rpc/stop_emails', { method: 'POST', headers: { apikey: CONFIG.supabaseKey, Authorization: 'Bearer ' + CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: t }) });
    if (!r.ok) throw 0; m.textContent = "Done. You won't get any more follow-up emails."; b.remove();
  } catch { m.textContent = "That didn't work. " + write; b.disabled = false; }
});
