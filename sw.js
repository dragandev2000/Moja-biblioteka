const V = 'mb-v5';
const CDN_CACHE = 'mb-cdn';
const CDN = ['cdn.jsdelivr.net', 'tessdata.projectnaptha.com'];
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V && k !== CDN_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Aplikacija se otvara iz keša (radi bez interneta), a u pozadini se osvežava.
self.addEventListener('fetch', (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method === 'GET' && CDN.includes(u.hostname)) {
    // OCR biblioteka i jezik: keširaj da radi i bez interneta nakon prvog preuzimanja
    e.respondWith(caches.open(CDN_CACHE).then((c) => c.match(r).then((hit) => hit || fetch(r).then((res) => {
      if (res && res.ok) { const copy = res.clone(); c.put(r, copy); }
      return res;
    }))));
    return;
  }
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then((hit) => {
      const net = fetch(r)
        .then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
