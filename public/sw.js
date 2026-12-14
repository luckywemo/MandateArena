// Minimal service worker — exists so the app satisfies PWA install criteria.
// No offline caching: Mandate Arena is an online game; stale game state is worse than none.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(clients.claim()));
self.addEventListener("fetch",()=>{});
