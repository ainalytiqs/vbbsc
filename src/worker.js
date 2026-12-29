import { syncBookings } from './bookings-sync.js';

export default {
  // Static site: everything in public/
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
  // Every 15 minutes (wrangler.jsonc): copy new Microsoft Bookings customers to Brevo
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(syncBookings(env));
  },
};
