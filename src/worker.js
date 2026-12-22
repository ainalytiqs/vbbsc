import { handleRegister } from './register.js';

// Static assets don't answer byte-range requests, which Safari needs to play video.
// Serve the requested slice of .mp4 files ourselves.
async function serveVideo(request, env) {
  const asset = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
  if (!asset.ok) return asset;
  const headers = new Headers(asset.headers);
  headers.set('accept-ranges', 'bytes');
  headers.set('cache-control', 'public, max-age=2592000');
  headers.delete('content-length');
  const range = request.headers.get('range');
  const head = request.method === 'HEAD';
  if (!range) {
    if (head) { headers.set('content-length', asset.headers.get('content-length') || ''); return new Response(null, { headers }); }
    return new Response(asset.body, { headers });
  }
  const data = await asset.arrayBuffer();
  const size = data.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let start, end;
  if (m && m[1] !== '') { start = +m[1]; end = m[2] !== '' ? Math.min(+m[2], size - 1) : size - 1; }
  else if (m && m[2] !== '') { start = Math.max(size - +m[2], 0); end = size - 1; }
  if (start === undefined || start > end || start >= size) {
    headers.set('content-range', `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set('content-range', `bytes ${start}-${end}/${size}`);
  headers.set('content-length', String(end - start + 1));
  return new Response(head ? null : data.slice(start, end + 1), { status: 206, headers });
}

export default {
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
    if (pathname.endsWith('.mp4') && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveVideo(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
