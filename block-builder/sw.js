"use strict";
/* Block Builder service worker. Scope stays ./ (this folder only).
   Saves live in localStorage and are never touched by cache updates. */
const CACHE = "block-builder-v2.3.2";
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.158.0/three.min.js";
const PRECACHE = [
  "./index.html", /* navigation fallback key; "./" would duplicate it */
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./maskable-512.png"
];

self.addEventListener("install", (event) => {
  /* No skipWaiting here: the page shows "Update ready - Tap to refresh",
     saves the world, then posts SKIP_WAITING. */
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE))
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith("block-builder-") && name !== CACHE)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

function isIconOrManifest(url) {
  return /\/(manifest\.json|icon-192\.png|icon-512\.png|maskable-512\.png)$/.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Three.js CDN: exact-URL allowlist, cache-first runtime cache so the
     game plays fully offline after the first online load. */
  if (req.url === THREE_URL) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(THREE_URL);
        if (hit) return hit;
        const res = await fetch(req);
        if (res && res.ok) cache.put(THREE_URL, res.clone());
        return res;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return; /* nothing else cross-origin */

  const isNavigation = req.mode === "navigate" ||
    url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");

  if (isNavigation) {
    /* Network-first for the page; cache key normalised to ./index.html
       (query-string variants are never cached separately). */
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok) cache.put("./index.html", res.clone());
          return res;
        } catch (err) {
          const hit = await cache.match("./index.html");
          if (hit) return hit;
          throw err;
        }
      })
    );
    return;
  }

  if (isIconOrManifest(url)) {
    /* Cache-first with background revalidate. */
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req, { ignoreSearch: true });
        const refresh = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || refresh;
      })
    );
    return;
  }

  /* Everything else same-origin: network-first, cache fallback. */
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        throw err;
      }
    })
  );
});
