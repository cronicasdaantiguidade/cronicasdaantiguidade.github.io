/* sw.js · Crônicas como app (PWA) · ADA, 09/12/2026
   Regra: com internet, tudo vem da rede (o site nunca fica velho); a cópia guardada só serve sem internet.
   Áudio (.mp3) e pedidos com Range não são guardados (pesados; o tocador pede pedaços). */
var CACHE = "cronicas-v7"; // v7 · 15/12 tradução sob a marca em EN e ES; v6 · 13/12 páginas de texto sem vão e barra da Bíblia; v5 · 12/12 botão da agenda; v4 · 12/12/2026 (revisão final): fontes e imagens saem da cópia guardada na volta e se atualizam por trás
var FIXO = /\/fontes\/|\.(woff2|webp|png|jpg|jpeg|svg|ico)$/i; // v3 · 11/12/2026: menu com ícone e nome (F1.4 A) e barra dos versículos em uma linha (F1.10 B)
var BASICO = ["./", "biblia.html", "agenda.html", "estilo.css", "tema.js", "biblia.js", "audio.js", "app.js", "marcas.js",
  "fontes/sourcesans3.woff2", "fontes/imfell.woff2", "fontes/imfell-sc.woff2", "favicon.svg", "icone-192.png"];
self.addEventListener("install", function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(BASICO.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (ev) {
  var r = ev.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range") || /\.mp3$/i.test(u.pathname)) return;
  if (FIXO.test(u.pathname)) {  // guardada primeiro (rápido na volta); a rede atualiza a cópia por trás
    ev.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(r).then(function (m) {
        var rede = fetch(r).then(function (resp) { if (resp && resp.ok && resp.type === "basic") c.put(r, resp.clone()); return resp; });
        if (m) { rede.catch(function () {}); return m; }
        return rede;
      });
    }));
    return;
  }
  ev.respondWith(fetch(r).then(function (resp) {
    if (resp && resp.ok && resp.type === "basic") { var copia = resp.clone(); caches.open(CACHE).then(function (c) { c.put(r, copia); }); }
    return resp;
  }).catch(function () {
    return caches.match(r).then(function (m) { return m || (r.mode === "navigate" ? caches.match("./") : undefined); });
  }));
});
