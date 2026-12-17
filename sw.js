/* ==========================================================================
   ADVENTURER CODEX - 5E SHEET SERVICE WORKER (OFFLINE PWA ENGINE)
   ========================================================================== */

const CACHE_NAME = "adventurer-codex-5e-v120";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./subclasses-data.js",
  "./rules5e-data.js",
  "./rules2024-data.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg"
];

// Install: Pre-cache core application shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("PWA pre-cache warning:", err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up legacy caches from earlier versions
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Strategy: Stale-While-Revalidate for app assets, Network-First for external CDN
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Skip non-GET requests or Firestore / Firebase Auth websockets
  if (
    req.method !== "GET" ||
    url.protocol.startsWith("chrome-extension") ||
    url.pathname.startsWith("/__/auth/") ||
    url.hostname.includes("firestore.googleapis.com") ||
    url.hostname.includes("identitytoolkit.googleapis.com") ||
    url.hostname.includes("securetoken.googleapis.com")
  ) {
    return;
  }

  // Same-origin core files: Network-first (bypassing stale HTTP disk cache) with cache fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const resClone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          }
          return networkRes;
        })
        .catch(() => {
          return caches.match(req, { ignoreSearch: true }).then((cachedRes) => {
            if (cachedRes) return cachedRes;
            if (req.mode === "navigate") {
              return caches.match("./index.html", { ignoreSearch: true }).then((fallback) => {
                return fallback || new Response("Offline", { status: 503, statusText: "Offline" });
              });
            }
            return new Response("", { status: 503, statusText: "Offline" });
          });
        })
    );
    return;
  }

  // Third-party assets & APIs: Network-first with timeout, falling back to cache or 503
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
  event.respondWith(
    fetch(req, controller ? { signal: controller.signal } : undefined)
      .then((networkRes) => {
        if (timer) clearTimeout(timer);
        if (networkRes && networkRes.status === 200) {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        }
        return networkRes;
      })
      .catch(() => {
        if (timer) clearTimeout(timer);
        return caches.match(req, { ignoreSearch: true }).then((cachedRes) => {
          return cachedRes || new Response("", { status: 503, statusText: "Offline" });
        });
      })
  );
});
