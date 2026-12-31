// Get F*ing Jacked offline cache. Bump VERSION when files change so phones pick up the update.
const VERSION = 'gfj-v4.16.1';
const FILES = ['./', 'index.html', 'js/data.js', 'js/exinfo.js', 'js/figure.js', 'js/figure3d.js', 'js/mocap.js', 'js/poses.js', 'js/vendor/three.module.min.js', 'js/vendor/three.core.js', 'js/vendor/GLTFLoader.js', 'js/vendor/BufferGeometryUtils.js', 'js/vendor/SkeletonUtils.js', 'js/custom/body.js', 'js/custom/char.js', 'js/custom/face.js', 'js/custom/hair.js', 'js/custom/builder.js', 'js/custom/model.js', 'models/jake_v3.glb?v=1', 'models/muscles.glb?v=1', 'js/muscle3d.js', 'js/engine.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'img/splash/end.jpg', 'img/splash/first.jpg', 'img/splash/open.mp4', 'img/hair/male.webp', 'img/hair/female.webp'];
// v4.15: big files that never change under the same address are copied from the last version instead of downloaded again.
// If one ever does change, give it a new ?v= number (models) or a new name (vendor, video), here and where it is used.
const STAY = /\/(models|js\/vendor|img\/splash)\//;
const LISTED = new Set(FILES.filter((f) => !f.includes('?')).map((f) => new URL(f, self.location).pathname));
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const now = await caches.open(VERSION);
    await Promise.all(FILES.map(async (f) => {
      const url = new URL(f, self.location).href, had = STAY.test(url) && (await caches.match(url));
      if (had) return now.put(url, had);
      const r = await fetch(new Request(url, { cache: 'reload' }));
      if (!r.ok || r.status !== 200) throw new Error('could not get ' + f);
      return now.put(url, r);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  // v4.8.1: carry the bodies, hair, face reader and fonts over from the last version first, so everything still works offline right after an update
  const keep = async (k) => { const old = await caches.open(k), now = await caches.open(VERSION); for (const r of await old.keys()) if ((/\/(models\/custom|vendor\/mediapipe)\//.test(r.url) || new URL(r.url).hostname.includes('fonts.')) && !(await now.match(r))) { const hit = await old.match(r); if (hit) await now.put(r, hit); } };
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => keep(k).catch(() => {}).then(() => caches.delete(k))))).then(() => self.clients.claim()));
});
// iPhones ask for video in pieces: cut them from the saved copy
async function piece(req) {
  const hit = await (await caches.open(VERSION)).match(req, { ignoreSearch: true });
  if (!hit) return fetch(req);
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return hit;
  const b = await hit.arrayBuffer(), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  if (a >= b.byteLength) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.byteLength } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': String(z - a + 1) } });
}
// v4.15: the saved copy first, so the app opens at once whatever the signal. A new version downloads whole in the background and shows on the next open.
// v4.6: the "Make your own" bodies, hair and the face reader (js/vendor/mediapipe, ~18 MB) are not listed above: each is cached the first time it is used.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname.includes('fonts.')) {
    e.respondWith(caches.open(VERSION).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('.mp4')) { if (LISTED.has(url.pathname)) e.respondWith(piece(e.request)); return; } // the long trailer streams straight from the network
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    if (e.request.cache !== 'reload') {
      const hit = (await c.match(e.request)) || (LISTED.has(url.pathname) && (await c.match(e.request, { ignoreSearch: true })));
      if (hit) return hit;
    }
    try {
      const r = await fetch(e.request, { cache: e.request.cache === 'reload' ? 'reload' : 'no-cache' });
      if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(c.put(e.request, copy).catch(() => {})); }
      return r;
    } catch (err) {
      return (await caches.match(e.request)) || (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? await c.match('index.html') : null) || Response.error();
    }
  })());
});
