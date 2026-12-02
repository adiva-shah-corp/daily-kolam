// Offline support. Pages and puzzles come from the network first so players always get the latest,
// falling back to the saved copy when offline; icons and scripts come from the saved copy first.
// Results and sign-ups (/api/) always go to the network.
const CACHE = "daily-kolam-v1";
const CORE = ["/", "/kolam.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/favicon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const networkFirst = e.request.mode === "navigate" || url.pathname.startsWith("/puzzles/") || url.pathname === "/kolam.js";
  if (networkFirst) {
    e.respondWith(fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(m => m || caches.match("/"))));
  } else {
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    })));
  }
});
