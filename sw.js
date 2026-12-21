/* sw.js · Crônicas como app (PWA) · ADA, 09/12/2026
   Regra: com internet, tudo vem da rede (o site nunca fica velho); a cópia guardada só serve sem internet.
   15/12/2026 (RP-089): CACHE e ARQUIVOS são escritos pelo construir_site.py; a versão (?v=) vem do conteúdo de cada arquivo.
   Página e arquivo sem versão são sempre conferidos com a rede (nunca a cópia de 10 min do navegador).
   Áudio (.mp3) e pedidos com Range não são guardados (pesados; o tocador pede pedaços). */
var CACHE = "cronicas-40b0fea673";
var ARQUIVOS = ["estilo.css?v=351b99e3f4", "tema.js?v=50f304cbbe", "biblia.js?v=6331b840cf", "audio.js?v=e055c766e9", "app.js?v=062a1b7246", "marcas.js?v=ad724dfd0c"];
var FIXO = /\/fontes\/|\.(woff2|webp|png|jpg|jpeg|svg|ico)$/i; // v3 · 11/12/2026: menu com ícone e nome (F1.4 A) e barra dos versículos em uma linha (F1.10 B)
var BASICO = ["./", "en/", "es/", "biblia.html", "agenda.html",
  "fontes/sourcesans3.woff2", "fontes/imfell.woff2", "fontes/imfell-sc.woff2", "favicon.svg", "icone-192.png"].concat(ARQUIVOS);
self.addEventListener("install", function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(BASICO.map(function (u) { return c.add(new Request(u, { cache: "no-cache" })).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (ev) {
  var r = ev.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range") || /\.mp3$/i.test(u.pathname)) return;
  if (/^\?v=[0-9a-f]{10}$/.test(u.search)) {  // com versão: o conteúdo nunca muda neste endereço; a cópia guardada basta
    ev.respondWith(caches.match(r).then(function (m) {
      return m || fetch(r).then(function (resp) {
        if (resp && resp.ok && resp.type === "basic") { var copia = resp.clone(); caches.open(CACHE).then(function (c) { c.put(r, copia); }); }
        return resp;
      });
    }));
    return;
  }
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
  ev.respondWith(fetch(r, { cache: "no-cache" }).then(function (resp) {
    if (resp && resp.ok && resp.type === "basic") { var copia = resp.clone(); caches.open(CACHE).then(function (c) { c.put(r, copia); }); }
    return resp;
  }).catch(function () {
    return caches.match(r).then(function (m) { return m || (r.mode === "navigate" ? caches.match(/\/en\//.test(u.pathname) ? "en/" : /\/es\//.test(u.pathname) ? "es/" : "./") : undefined); });
  }));
});
