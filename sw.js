const cacheName = "expense-control-v4";
const appShell = ["./", "./index.html", "./manifest.webmanifest", "./config.js", "./script.js", "./style.css", "./favicon.png", "./index.js", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(appShell)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== cacheName).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Nunca cacheie chamadas ao Supabase ou outros serviços externos.
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;

  // Rede primeiro para o usuário receber a versão nova depois do deploy;
  // o cache serve apenas como reserva offline.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(cacheName).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
