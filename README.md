# VBBSC landing page

One-page site for the Post-Peak Performance Review, served by a Cloudflare Worker
with static assets. No build step.

- `public/`: everything the website serves (pages, `media/`, `_headers`, `consent.js`)
  - `consent.js`: cookie banner and settings; passes the choice to Microsoft Clarity (consentv2)
  - `index.html`, `privacy-policy.html` (/privacy-policy), `thank-you.html` (/thank-you)
- `src/worker.js`: serves `public/` and runs the Bookings sync every 15 minutes
- `src/register.js`: `POST /api/register`, the capability pack form (first name, last name,
  email) → Brevo list 2. The PDF is `public/media/jan-van-breen-capability-pack.pdf`
- `src/bookings-sync.js`: copies new Microsoft Bookings customers (name, email) to Brevo
- `wrangler.jsonc`: Worker config (cron, `BREVO_LIST_ID` = 2, `BOOKINGS_BUSINESS_ID`)

## Booking flow

Every "Book a call" button opens a popup with the Microsoft Bookings calendar
(Bookacall@ainalytiqs.com). Visitors enter their details in Bookings only.

## Bookings → Brevo sync

Every 15 minutes the Worker reads new appointments through Microsoft Graph and saves each
customer to Brevo list 2 (first word of the name → NOMBRE, the rest → APELLIDOS). The KV
namespace `vbbsc-sync` (binding `SYNC_STATE`) remembers the last successful run. The first
successful run catches up on everything booked in the last 90 days. Until the Entra admin
grants consent, the logs say "Bookings sync waiting for admin consent" and nothing is lost.

Worker → Settings → Variables and Secrets:
- `MS_TENANT_ID`, `MS_CLIENT_ID` (text): the "VBBSC website bookings sync" app registration
  in Microsoft Entra, with the Microsoft Graph application permission Bookings.Read.All
  and admin consent
- `MS_CLIENT_SECRET` (secret): its client secret. It expires; renew it before the date
  shown in Entra → the app → Certificates & secrets
- `BREVO_API_KEY` (secret)

Results appear in the Worker's logs ("Bookings sync: ...").

## Deploy

Pushing to the connected branch redeploys. Manual: `npx wrangler deploy`.
