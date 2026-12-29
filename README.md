# VBBSC landing page

One-page site for the Post-Peak Performance Review, served by a Cloudflare Worker
with static assets. No build step.

- `public/`: everything the website serves (pages, `media/`, `_headers`, `consent.js`)
  - `consent.js`: cookie banner and settings; passes the choice to Microsoft Clarity (consentv2)
  - `index.html`, `privacy-policy.html` (/privacy-policy), `thank-you.html` (/thank-you)
- `src/worker.js`: serves `public/` and handles `POST /api/register`
- `src/register.js`: validates the booking form and saves the contact in Brevo
- `wrangler.jsonc`: Worker config (`BREVO_LIST_ID` = 2)

## Brevo

Secret: `BREVO_API_KEY` (Worker → Settings → Variables and Secrets, type Secret).

Field → Brevo attribute: first name → NOMBRE, last name → APELLIDOS, work email → email,
job title → JOB_TITLE, industry → INDUSTRY, phone → WHATSAPP (optional, no longer on the form),
insights tick box → OPT_IN (existing attribute). Contacts are added to list 2.

## Deploy

Pushing to the connected branch redeploys. Manual: `npx wrangler deploy`.
