'use strict';
// 離線也能打開：網頁與清單「先連網，失敗才用快取」，圖片「先用快取」
const V = 'd8dc5e356f';
const SHELL = ['./', 'index.html', 'app.js', 'theme.js', 'data.json', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open('pb-' + V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== 'pb-' + V && k !== 'pb-img').map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/c\/[^/]+\.jpg$/.test(u.pathname)) {
    e.respondWith(caches.open('pb-img').then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }))));
    return;
  }
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const cp = r.clone(); caches.open('pb-' + V).then((c) => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
