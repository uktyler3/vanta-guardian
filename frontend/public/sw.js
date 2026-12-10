/* VANTA AI service worker: offline app shell + cached visual assets. API calls are never cached. */
const VERSION = 'vanta-v1';
const SHELL = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png',
  '/assets/guardian/head_color.webp', '/assets/guardian/head_depth.png', '/assets/guardian/head_masks.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;
  if (url.pathname.includes('hot-update') || url.pathname.startsWith('/ws') || url.pathname.startsWith('/sockjs')) return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put('/index.html', copy));
      return r;
    }).catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(request).then((hit) => {
    const net = fetch(request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(request, copy)); }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});

self.addEventListener('push', (e) => {
  const data = e.data ? e.data.json() : { title: 'VANTA AI', body: '' };
  e.waitUntil(self.registration.showNotification(data.title || 'VANTA AI', { body: data.body, icon: '/icons/icon-192.png' }));
});
