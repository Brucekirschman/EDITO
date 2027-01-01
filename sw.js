const CACHE_NAME = "edito-v0.6.3-3";
const ASSETS = [
  "./",
  "./EDITO-v0.6.html",
  "./EDITO-v0.6.3.html",
  "./EDITO-v0.6.3-MANUAL.html",
  "./EDITO-v0.6.3-MANUAL-ESP.html",
  "./EDITO-v0.6.3-OPERATIONS.html",
  "./EDITO-v0.6.3-OPERATIONS-ESP.html",
  "./EDITO-FREEBUFF-GUIDE.html",
  "./EDITO-FREEBUFF-GUIDE-ESP.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && url.pathname.indexOf("/api/") === 0) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return res;
      }).catch(() => cached);
    })
  );
});
