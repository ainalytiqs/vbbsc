// Runs on the cron trigger in wrangler.jsonc: reads new Microsoft Bookings appointments
// through Microsoft Graph and saves each customer (name, email) as a contact in Brevo.
//
// Needs (Worker → Settings → Variables and Secrets):
//   MS_TENANT_ID, MS_CLIENT_ID   app registration in Microsoft Entra (text)
//   MS_CLIENT_SECRET             its client secret (secret)
//   BREVO_API_KEY                (secret, already set)
// BOOKINGS_BUSINESS_ID and BREVO_LIST_ID are set in wrangler.jsonc; SYNC_STATE is a KV namespace
// that remembers when the last successful sync ran.
//
// Until the Entra admin grants consent for Bookings.Read.All, Microsoft refuses the read: the
// sync logs "waiting for admin consent" and tries again on the next run. The first run that
// succeeds catches up on everything booked in the last 90 days (CATCH_UP_DAYS); after that each
// run picks up what was booked since the previous successful run.

const GRAPH = 'https://graph.microsoft.com/v1.0';
const CATCH_UP_DAYS = 90;
// Each run re-checks a little before the previous one, so a slow run misses nothing.
// Saving a contact twice is harmless (Brevo updates it).
const OVERLAP_MIN = 15;
const LAST_SYNC_KEY = 'last_sync';

class NoAccess extends Error {}

async function graphToken(env) {
  const res = await fetch(`https://login.microsoftonline.com/${env.MS_TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.MS_CLIENT_ID,
      client_secret: env.MS_CLIENT_SECRET,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) throw new Error(`Microsoft sign-in failed (${res.status}): ${j.error_description || j.error || ''}`);
  return j.access_token;
}

// Appointments from CATCH_UP_DAYS ago to a year ahead, following Graph's paging.
async function listAppointments(env, token, now) {
  const biz = encodeURIComponent(env.BOOKINGS_BUSINESS_ID);
  const start = new Date(now - CATCH_UP_DAYS * 86400e3).toISOString();
  const end = new Date(now + 365 * 86400e3).toISOString();
  let url = `${GRAPH}/solutions/bookingBusinesses/${biz}/calendarView?start=${start}&end=${end}`;
  const all = [];
  while (url) {
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
    const j = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 403) throw new NoAccess(j.error?.message || String(res.status));
    if (!res.ok) throw new Error(`Bookings read failed (${res.status}): ${j.error?.message || ''}`);
    all.push(...(j.value || []));
    url = j['@odata.nextLink'];
  }
  return all;
}

// Each appointment's customers (newer field) or the older single-customer fields.
function customersOf(appt) {
  const list = (appt.customers || []).map((c) => ({ name: c.name, email: c.emailAddress }));
  if (!list.length && appt.customerEmailAddress) list.push({ name: appt.customerName, email: appt.customerEmailAddress });
  return list
    .map((c) => ({ name: String(c.name || '').trim(), email: String(c.email || '').trim().toLowerCase() }))
    .filter((c) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email));
}

async function saveToBrevo(env, { name, email }) {
  const [first, ...rest] = name.split(/\s+/);
  const attributes = {};
  if (first) attributes.NOMBRE = first.slice(0, 60);
  if (rest.length) attributes.APELLIDOS = rest.join(' ').slice(0, 80);
  const res = await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email, attributes, listIds: [Number(env.BREVO_LIST_ID || 2)], updateEnabled: true }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text().catch(() => '')}`);
}

export async function syncBookings(env, now = Date.now()) {
  const missing = ['MS_TENANT_ID', 'MS_CLIENT_ID', 'MS_CLIENT_SECRET', 'BREVO_API_KEY', 'BOOKINGS_BUSINESS_ID'].filter((k) => !env[k]);
  if (missing.length) {
    console.log('Bookings sync skipped, not configured yet. Missing:', missing.join(', '));
    return { skipped: true, missing };
  }
  const last = env.SYNC_STATE ? Date.parse((await env.SYNC_STATE.get(LAST_SYNC_KEY)) || '') : NaN;
  const catchUp = Number.isNaN(last);
  const token = await graphToken(env);
  let appts;
  try {
    appts = await listAppointments(env, token, now);
  } catch (e) {
    if (!(e instanceof NoAccess)) throw e;
    console.log('Bookings sync waiting for admin consent (Microsoft refused the read: ' + e.message + '). Will retry next run.');
    return { waitingForConsent: true };
  }
  const since = catchUp ? now - CATCH_UP_DAYS * 86400e3 : last - OVERLAP_MIN * 60e3;
  // Only appointments booked since the last successful run. If Graph gives no creation time, include it anyway.
  const fresh = appts.filter((a) => !a.createdDateTime || Date.parse(a.createdDateTime) >= since);
  const seen = new Set();
  let saved = 0, failed = 0;
  for (const a of fresh) {
    for (const c of customersOf(a)) {
      if (seen.has(c.email)) continue;
      seen.add(c.email);
      try {
        await saveToBrevo(env, c);
        saved++;
      } catch (e) {
        failed++;
        console.log('Could not save booking contact:', e.message);
      }
    }
  }
  // Move the bookmark only when every contact was saved, so failures are retried next run.
  if (!failed && env.SYNC_STATE) await env.SYNC_STATE.put(LAST_SYNC_KEY, new Date(now).toISOString());
  console.log(`Bookings sync${catchUp ? ' (catch-up)' : ''}: ${appts.length} in range, ${fresh.length} new, ${saved} saved to Brevo, ${failed} failed`);
  return { catchUp, inRange: appts.length, fresh: fresh.length, saved, failed };
}
