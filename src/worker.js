import { syncBookings } from './bookings-sync.js';
import { handleRegister } from './register.js';

export default {
  // Static site from public/, plus POST /api/register (capability pack form)
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/register') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ ok: false, error: 'Method not allowed.' }), {
          status: 405,
          headers: { 'content-type': 'application/json', allow: 'POST' },
        });
      }
      return handleRegister(request, env);
    }
    return env.ASSETS.fetch(request);
  },
  // Every 15 minutes (wrangler.jsonc): copy new Microsoft Bookings customers to Brevo
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(syncBookings(env));
  },
};
