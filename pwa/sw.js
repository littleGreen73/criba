// Criba · service worker «red primero» para la carcasa (ADR-C08). No toca /api/ ni /acceso/.
// El motor sustituye __VERSION__ por su versión al servir este fichero: con una versión nueva
// cambia el nombre de la caché, se instala solo y borra la anterior (SPEC-003 FR-008).
const CACHE = "criba-carcasa-__VERSION__";
const CARCASA = ["./", "index.html", "estilo.css", "app.js", "manifest.webmanifest", "icono.svg",
                 "icono-192.png", "icono-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CARCASA)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k.startsWith("criba-carcasa-") && k !== CACHE)
      .map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/acceso/")) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});
