"use strict";
/* CHEVROLETY 4 — Service Worker.
   - الكود (HTML/JS/CSS/manifest): الشبكة أولاً مع رجوع للكاش دون اتصال، فيصل التحديث فور النشر.
   - الصور والأيقونات: الشبكة أولاً أيضاً (حتى لا تبقى صورة قديمة أو فاضية في الكاش).
   غيّر CACHE_VERSION عند كل إصدار لتنظيف الكاش القديم. */
const CACHE_VERSION = "4.0.7";
const CACHE_NAME = `chevrolety-shell-v${CACHE_VERSION}`;
const APP_SHELL = [
  "./", "./index.html", "./style.css", "./app.js", "./speed-fusion.js", "./speed-sources.js",
  "./gauges.js", "./distance-tracker.js", "./icons.js", "./obd-ble.js", "./modules.js", "./obd-live.js", "./alarms.js", "./map-trip.js", "./account.js", "./sensors.js", "./sim-tests.js", "./sensor-icons.js",
  "./manifest.json", "./logo.png", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./car-night.jpg", "./car-day.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, { cache: "reload" });
        if (response.ok) await cache.put(path, response);
      } catch (error) { console.warn("تعذر تخزين ملف:", path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("chevrolety-shell-") && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isCode = request => request.mode === "navigate" || /\.(?:js|css|html|json|png|jpe?g|webp|svg|ico)$/.test(new URL(request.url).pathname);

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // الخرائط وغيرها تمر مباشرة

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (isCode(request)) {
      try {
        const fresh = await fetch(request, { cache: "no-cache" });
        if (fresh && fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      } catch (_) {
        return (await cache.match(request, { ignoreSearch: true }))
          || (request.mode === "navigate" ? await cache.match("./index.html") : null)
          || new Response("Offline", { status: 503, statusText: "Offline" });
      }
    }
    const cached = await cache.match(request);
    const refresh = fetch(request).then(res => { if (res && res.ok) cache.put(request, res.clone()); return res; }).catch(() => null);
    if (cached) { event.waitUntil(refresh); return cached; }
    return (await refresh) || new Response("Offline", { status: 503, statusText: "Offline" });
  })());
});
