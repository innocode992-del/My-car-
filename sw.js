"use strict";
const CACHE_NAME = "chevrolety-shell-v3.0.0";
const APP_SHELL = [
  "./", "./index.html", "./style.css", "./app.js", "./speed-fusion.js",
  "./gauges.js", "./distance-tracker.js", "./icons.js", "./obd-ble.js", "./modules.js", "./obd-live.js", "./manifest.json",
  "./icons/logo.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./assets/car-night.jpg", "./assets/car-day.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, { cache: "reload" });
        if (response.ok) await cache.put(path, response);
      } catch (error) {
        console.warn("تعذر تخزين ملف:", path, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("chevrolety-shell-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const networkUpdate = fetch(request).then(async response => {
    if (response && response.ok && (response.type === "basic" || response.type === "default")) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  }).catch(() => null);

  // Stale-While-Revalidate: return cached content immediately, refresh cache in background.
  event.waitUntil(networkUpdate.then(() => undefined));
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const fresh = await networkUpdate;
    if (fresh) return fresh;
    if (request.mode === "navigate") return (await cache.match("./index.html")) || Response.error();
    return new Response("Offline", { status: 503, statusText: "Offline" });
  })());
});
