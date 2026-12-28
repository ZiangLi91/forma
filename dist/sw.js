// Offline use: pages come from the network when there is one, and dictionary
// and text files from the cache once they have been opened.
// Raise VERSION whenever files in data/ change.
const VERSION = "forma-2.3.10";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith("forma-") && key !== VERSION) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  // The voice engine keeps its large files itself.
  if (/\/voice\/kokoro-/.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (url.pathname.includes("/data/")) {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    try {
      const fresh = await fetch(request);
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    } catch (error) {
      const hit = await cache.match(request, { ignoreSearch: true });
      if (hit) return hit;
      throw error;
    }
  })());
});
