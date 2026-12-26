// 更新したファイルを上げるときは、この番号を1つ上げる
const VERSION = 'hoikushi-clear-v1';
const FILES = ['./', 'index.html', 'app.js', 'music.js', 'glyphs.js', 'q-psy-edu.js', 'q-fam-care.js', 'q-food-prac.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('hoikushi-clear-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: new URL(e.request.url).origin === location.origin });
    if (hit) return hit;
    const r = await fetch(e.request);
    if (/fonts\.(googleapis|gstatic)\.com/.test(e.request.url)) c.put(e.request, r.clone());
    return r;
  }));
});
