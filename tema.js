/* tema.js · v1.4 · 12/12/2026 (F1.3, F1.5, F1.6; DM-02 G04: o ícone "Instalar o app" saiu do rodapé e foi para o topo, junto do PT)
   Claro e escuro: abre no claro (design principal) até a pessoa escolher o escuro; a escolha fica guardada neste navegador.
   Um ícone só: mostra o fundo atual (sol = claro, lua = escuro) e troca num clique. A troca do ícone é pelo CSS ([data-theme]).
   Idioma: <details class="idioma"> fecha no Esc e no clique fora.
   App: marca <html class="app"> quando o site roda instalado (antes do 1º desenho: o que é só do app não mexe no layout);
   no celular pelo navegador guarda o pedido de instalação do Android e baixa o app.js depois da carga (aviso discreto). */
(function () {
  var raiz = document.documentElement, chave = "cronicas-tema";
  var ROT = { pt: ["Mudar para o fundo claro", "Mudar para o fundo escuro"], en: ["Switch to the light background", "Switch to the dark background"], es: ["Cambiar al fondo claro", "Cambiar al fondo oscuro"] };
  function salvo() { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function atual() { return raiz.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  // 08/12/2026 (Paulo): o claro é o design principal; o escuro só quando a pessoa escolhe.
  raiz.setAttribute("data-theme", salvo() === "dark" ? "dark" : "light");

  // ---------- app instalado × navegador ----------
  var local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  if (local && /[?&]tema=escuro/.test(location.search)) raiz.setAttribute("data-theme", "dark");   // conferência local (capturas)
  var noApp = (local && /[?&]app=teste/.test(location.search)) || (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (noApp) raiz.classList.add("app");
  var celular = !noApp && ((local && /[?&]aviso=teste/.test(location.search)) ||
    (window.matchMedia && matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600));
  // 12/12/2026 ~19:10 (DM-02 G04, Paulo reprovou no rodapé): o ícone "Instalar o app" fica no topo, à esquerda do PT,
  // só o desenho (celular com a seta entrando), sem palavra. Aparece só quando dá para instalar: com o pedido de
  // instalação do navegador (Chrome, Edge, Android) ou no iPhone/iPad pelo navegador (o clique explica o caminho).
  // No app instalado e no navegador sem o pedido, não aparece. Teste local: ?instalar=teste (e &ios=teste).
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) || (local && /[?&]ios=teste/.test(location.search));
  var testeInst = local && /[?&]instalar=teste/.test(location.search);
  addEventListener("beforeinstallprompt", function (ev) { if (celular) ev.preventDefault(); window.cronicasPedidoInstalar = ev; var b = document.querySelector(".baixar-app"); if (b) b.hidden = false; });
  if (!noApp) addEventListener("DOMContentLoaded", function () {
    var ctrl = document.querySelector("header.top .ctrl"); if (!ctrl) return;
    var L = raiz.getAttribute("data-lingua") || "pt";
    var TX = { pt: ["Instalar o app", "No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”."],
               en: ["Install the app", "On iPhone: tap Share, then “Add to Home Screen”."],
               es: ["Instalar la app", "En iPhone: toque Compartir y luego “Agregar a pantalla de inicio”."] }[L] || null;
    if (!TX) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "baixar-app";
    b.setAttribute("aria-label", TX[0]); b.title = TX[0];
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M10.5 19h3"/><path d="M12 6v8"/><path d="m8.8 11 3.2 3.2 3.2-3.2"/></svg>';
    b.hidden = !(window.cronicasPedidoInstalar || ios || testeInst);
    var d = document.createElement("span"); d.className = "baixar-dica"; d.hidden = true; d.setAttribute("role", "status"); d.textContent = TX[1];
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var ev = window.cronicasPedidoInstalar;
      if (ev) {
        ev.prompt(); window.cronicasPedidoInstalar = null; b.hidden = true;
        if (window.goatcounter && goatcounter.count) goatcounter.count({ path: "app-topo-instalar", title: "Topo: clicou em Instalar", event: true });
        return;
      }
      d.hidden = !d.hidden;
    });
    document.addEventListener("click", function (e) { if (!d.hidden && !d.contains(e.target)) d.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") d.hidden = true; });
    addEventListener("appinstalled", function () { b.remove(); d.remove(); });
    var cx = document.createElement("span"); cx.className = "baixar-cx"; cx.appendChild(b); cx.appendChild(d);
    ctrl.insertBefore(cx, ctrl.firstChild);
  });
  if (noApp || celular) addEventListener("load", function () {
    var s = document.createElement("script"); s.src = (raiz.getAttribute("data-base") || "") + (window.cronicasArq ? window.cronicasArq("app.js") : "app.js"); s.async = true; document.head.appendChild(s);
  });

  function pinta() {
    var b = document.querySelector(".tema"); if (!b) return;
    var r = ROT[raiz.getAttribute("data-lingua")] || ROT.pt, escuro = atual() === "dark";
    b.setAttribute("aria-label", escuro ? r[0] : r[1]); b.title = escuro ? r[0] : r[1];
  }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.querySelector(".tema");
    if (b) {
      pinta();
      b.addEventListener("click", function () {
        var novo = atual() === "dark" ? "light" : "dark";
        raiz.setAttribute("data-theme", novo);
        try { localStorage.setItem(chave, novo); } catch (e) {}
        pinta();
      });
    }
    var idi = document.querySelector("details.idioma");
    if (idi) {
      document.addEventListener("click", function (ev) { if (idi.open && !idi.contains(ev.target)) idi.open = false; });
      idi.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && idi.open) { idi.open = false; idi.querySelector("summary").focus(); } });
    }
  });
})();
/* v1.1 · 09/12/2026 · o clique do mouse não deixa o botão em foco (sem o destaque do Chrome); o teclado segue igual */
document.addEventListener("mousedown", function (ev) {
  var b = ev.target.closest && ev.target.closest("button, a[href], summary");
  if (b && !b.matches("input, select, textarea")) ev.preventDefault();
}, true);

/* RP-027 (11/12/2026): foco visível só para quem navega pelo teclado; o clique e o toque desligam */
(function () { var r = document.documentElement;
  document.addEventListener("keydown", function (e) { if (e.key === "Tab") r.classList.add("teclado"); }, true);
  document.addEventListener("pointerdown", function () { r.classList.remove("teclado"); }, true); })();
