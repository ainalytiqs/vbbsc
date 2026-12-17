# VBBSC landing page

Static one-page site for the Post-Peak Performance Review. No build step.

- `index.html`: the page
- `media/`: photos (Unsplash licence) and the podcast highlight clip
- `_headers`: Cloudflare Pages caching and security headers

## Deploy on Cloudflare Pages

Dashboard (Git integration): Workers & Pages → Create → Pages → Connect to Git →
`ainalytiqs/vbbsc`. Framework preset: None. Build command: empty.
Build output directory: `/`. Then Custom domains → add `vbbsc.eu` (and `www.vbbsc.eu`).

CLI: `npx wrangler pages deploy . --project-name vbbsc`
