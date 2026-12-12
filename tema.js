/* tema.js · v1.3 · 12/12/2026 (F1.3, F1.5, F1.6; DM-02: botão discreto "Instalar o app" no rodapé)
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
  // 12/12/2026 (DM-02, Paulo): o pedido de instalação fica guardado em qualquer aparelho, para o botão discreto do rodapé
  addEventListener("beforeinstallprompt", function (ev) { if (celular) ev.preventDefault(); window.cronicasPedidoInstalar = ev; });
  if (!noApp) addEventListener("DOMContentLoaded", function () {
    var pe = document.querySelector("footer"); if (!pe) return;
    var L = raiz.getAttribute("data-lingua") || "pt";
    var TX = { pt: ["Instalar o app", "No Chrome ou no Edge: menu ⋮ › Transmitir, salvar e compartilhar › Instalar. No iPhone: Compartilhar › Adicionar à Tela de Início."],
               en: ["Install the app", "In Chrome or Edge: menu ⋮ › Cast, save and share › Install. On iPhone: Share › Add to Home Screen."],
               es: ["Instalar la app", "En Chrome o Edge: menú ⋮ › Enviar, guardar y compartir › Instalar. En iPhone: Compartir › Añadir a pantalla de inicio."] }[L] || null;
    if (!TX) return;
    var cx = document.createElement("span"); cx.className = "instalar-pe";
    var b = document.createElement("button"); b.type = "button"; b.textContent = TX[0];
    var d = document.createElement("span"); d.className = "instalar-dica"; d.hidden = true; d.textContent = TX[1];
    b.addEventListener("click", function () {
      var ev = window.cronicasPedidoInstalar;
      if (ev) { ev.prompt(); window.cronicasPedidoInstalar = null; if (window.goatcounter && goatcounter.count) goatcounter.count({ path: "app-rodape-instalar", title: "Rodapé: clicou em Instalar", event: true }); return; }
      d.hidden = !d.hidden;
    });
    addEventListener("appinstalled", function () { cx.remove(); });
    cx.appendChild(b); cx.appendChild(d); pe.appendChild(cx);
  });
  if (noApp || celular) addEventListener("load", function () {
    var s = document.createElement("script"); s.src = (raiz.getAttribute("data-base") || "") + "app.js"; s.async = true; document.head.appendChild(s);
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
