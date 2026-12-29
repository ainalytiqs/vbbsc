// POST /api/register: receives the booking form (first name, last name, email; job title,
// industry and phone are optional) and creates or updates the contact in Brevo.
// Needs the secret BREVO_API_KEY. BREVO_LIST_ID is set in wrangler.jsonc (default 2).

const INDUSTRIES = [
  'Freight forwarding',
  'Contract logistics',
  'Parcel networks',
  'Out-of-home delivery',
  'E-commerce fulfilment',
  'Other',
];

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
  const job = clean(d.jobTitle, 100);
  const industry = clean(d.industry, 60);
  const phone = clean(d.phone, 24).replace(/[^\d+]/g, '');
  const optIn = d.marketing === true;

  const errors = {};
  if (!first) errors.firstName = 'Enter your first name.';
  if (!last) errors.lastName = 'Enter your last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Enter a valid work email.';
  if (industry && !INDUSTRIES.includes(industry)) errors.industry = 'Choose your industry.';
  if (phone && !/^\+[1-9]\d{6,14}$/.test(phone)) errors.phone = 'Enter a valid phone number.';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 422);

  const listId = Number(env.BREVO_LIST_ID || 2);
  const attributes = { NOMBRE: first, APELLIDOS: last, OPT_IN: optIn };
  if (job) attributes.JOB_TITLE = job;
  if (industry) attributes.INDUSTRY = industry;
  if (phone) attributes.WHATSAPP = phone;

  const send = (attrs) =>
    fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ email, attributes: attrs, listIds: [listId], updateEnabled: true }),
    });

  let res = await send(attributes);

  // If Brevo rejects an optional value (phone already on another contact,
  // or the opt-in attribute not created yet), save the required details anyway.
  if (res.status === 400) {
    const err = await res.json().catch(() => ({}));
    console.log('Brevo 400, retrying with required fields only:', JSON.stringify(err));
    const { WHATSAPP, OPT_IN, ...required } = attributes;
    res = await send(required);
  }

  if (res.ok) return json({ ok: true });

  const detail = await res.text().catch(() => '');
  console.log('Brevo error', res.status, detail);
  return json({ ok: false, error: 'Something went wrong. Please try again, or email jan.van.breen@vbbsc.eu.' }, 502);
}
