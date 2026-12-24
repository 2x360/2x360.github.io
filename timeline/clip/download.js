import { parseClip } from './links.js';

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || url.pathname !== new URL('save', self.registration.scope).pathname) return;
  const clip = parseClip(url.searchParams.get('clip'));
  if (!clip || event.request.method !== 'GET') return;
  event.respondWith((async () => {
    try {
      const response = await fetch(clip.url, {credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error();
      return new Response(response.body, {headers:{
        'Content-Type':'application/octet-stream',
        'Content-Disposition':'attachment; filename="Timeline.mp4"',
        'X-Content-Type-Options':'nosniff',
        'Cache-Control':'no-store'
      }});
    } catch {
      for (const client of await self.clients.matchAll()) client.postMessage('download-failed');
      return new Response(null, {status: 204});
    }
  })());
});
