// POST /api/register: the capability pack download form (first name, last name, work email).
// Saves the contact in Brevo list BREVO_LIST_ID (wrangler.jsonc). Needs the secret BREVO_API_KEY.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const clean = (v, max = 120) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export async function handleRegister(request, env) {
  if (!env.BREVO_API_KEY) return json({ ok: false, error: 'Form is not configured yet.' }, 500);

  let d;
  try {
    d = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }

  // Honeypot: real visitors never fill this hidden field.
  if (clean(d.website)) return json({ ok: true });

  const first = clean(d.firstName, 60);
  const last = clean(d.lastName, 80);
  const email = clean(d.email, 160).toLowerCase();

  const errors = {};
  if (!first) errors.firstName = 'Enter your first name.';
  if (!last) errors.lastName = 'Enter your last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Enter a valid work email.';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 422);

  const res = await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      email,
      attributes: { NOMBRE: first, APELLIDOS: last },
      listIds: [Number(env.BREVO_LIST_ID || 2)],
      updateEnabled: true,
    }),
  });
  if (res.ok) return json({ ok: true });

  console.log('Brevo error', res.status, await res.text().catch(() => ''));
  return json({ ok: false, error: 'Something went wrong. Please try again, or email jan.van.breen@vbbsc.eu.' }, 502);
}
