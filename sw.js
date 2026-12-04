const CACHE = "surdej-v32";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(r => { caches.open(CACHE).then(c => c.put("./index.html", r.clone())); return r; }).catch(() => caches.match("./index.html")));
    return;
  }
  if (url.origin === location.origin || url.hostname.endsWith("gstatic.com") || url.hostname.endsWith("googleapis.com")) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })));
  }
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs => { for (const c of cs) { if ("focus" in c) { c.navigate && c.navigate("./#surdej"); return c.focus(); } } return self.clients.openWindow("./#surdej"); })); });
/* Fodringspåmindelse i baggrunden (Chrome på Android, når appen er installeret) */
self.addEventListener("periodicsync", e => {
  if (e.tag !== "surdej-fodring") return;
  e.waitUntil((async () => {
    const c = await caches.open("surdej-meta"), r = await c.match("/__remind"); if (!r) return;
    const m = await r.json(); if (!m.due) return;
    const now = Date.now(), h = new Date(now).getHours();
    if (h >= 21 || h < 7) return;
    if (now < m.due - 3 * 3600000) return;
    const seen = await c.match("/__notified"); if (seen && (await seen.text()) === String(m.due)) return;
    await c.put("/__notified", new Response(String(m.due)));
    await self.registration.showNotification("Fodr surdejen", { body: m.body, icon: "icon-192.png", badge: "icon-192.png", tag: "surdej-fodring", data: { url: "./#surdej" } });
  })());
});
