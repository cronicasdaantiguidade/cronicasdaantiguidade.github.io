/* app.js · v1.0 · 10/12/2026 · ADA (F1.5)
   Baixado pelo tema.js só em dois casos, depois que a página carregou (não pesa na abertura):
   1. no app instalado: conta 1 abertura por sessão no GoatCounter (evento "app-aberto"; sem cookie, sem custo);
   2. no navegador do celular: aviso discreto "instale o app", fechável e lembrado no aparelho.
      Android: botão Instalar (pedido nativo do navegador). iPhone/iPad: explica Compartilhar › Adicionar à Tela de Início.
      Notebook e app instalado: nunca aparece. */
(function () {
  "use strict";
  var raiz = document.documentElement, L = raiz.getAttribute("data-lingua") || "pt", BASE = raiz.getAttribute("data-base") || "";
  var CH = "cronicas-app-aviso";
  var T = {
    pt: { msg: "Leve o Crônicas para a tela inicial: abre como app, volta ao capítulo onde você parou e guarda suas marcações na Bíblia.",
          ios: "No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.", inst: "Instalar", fechar: "Fechar o aviso", rot: "Instalar o app" },
    en: { msg: "Add Chronicles to your home screen: it opens like an app, returns to the chapter where you stopped and keeps your Bible highlights.",
          ios: "On iPhone: tap Share, then “Add to Home Screen”.", inst: "Install", fechar: "Close this notice", rot: "Install the app" },
    es: { msg: "Lleve Crónicas a la pantalla de inicio: abre como aplicación, vuelve al capítulo donde se quedó y guarda sus marcas en la Biblia.",
          ios: "En iPhone: toque Compartir y luego “Agregar a pantalla de inicio”.", inst: "Instalar", fechar: "Cerrar el aviso", rot: "Instalar la aplicación" }
  }[L] || null;
  function ler(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } }
  function gravar(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
  function evento(path, titulo) {                    // GoatCounter: o count.js chega assíncrono; tenta por ~10 s
    var n = 0;
    (function tenta() {
      if (window.goatcounter && window.goatcounter.count) { window.goatcounter.count({ path: path, title: titulo, event: true }); return; }
      if (++n < 20) setTimeout(tenta, 500);
    })();
  }

  if (raiz.classList.contains("app")) {
    gravar(CH, "instalado");
    if (!ler("cronicas-app-contado", true)) { gravar("cronicas-app-contado", "1", true); evento("app-aberto", "App aberto (instalado)"); }
    return;
  }

  // ---------- aviso no navegador do celular ----------
  if (!T || ler(CH)) return;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var teste = /[?&]aviso=teste/.test(location.search) && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var caixa = null;
  function fechar(motivo) { if (caixa) { caixa.remove(); caixa = null; } gravar(CH, motivo || "fechado"); }
  function mostrar(modo) {
    if (caixa || ler(CH)) return;
    caixa = document.createElement("aside"); caixa.className = "aviso-app"; caixa.setAttribute("aria-label", T.rot);
    var ic = document.createElement("img"); ic.src = BASE + "icone-192.png"; ic.alt = ""; ic.width = 36; ic.height = 36; caixa.appendChild(ic);
    var p = document.createElement("p"); p.textContent = T.msg + (modo === "ios" ? " " + T.ios : ""); caixa.appendChild(p);
    if (modo === "android") {
      var b = document.createElement("button"); b.type = "button"; b.className = "instalar"; b.textContent = T.inst;
      b.addEventListener("click", function () {
        var ev = window.cronicasPedidoInstalar; if (!ev) return;
        evento("app-aviso-instalar", "Aviso: clicou em Instalar");
        ev.prompt(); (ev.userChoice || Promise.resolve({})).then(function (r) { if (r.outcome === "accepted") fechar("instalado"); });
        window.cronicasPedidoInstalar = null;
      });
      caixa.appendChild(b);
    }
    var x = document.createElement("button"); x.type = "button"; x.className = "fechar"; x.setAttribute("aria-label", T.fechar); x.title = T.fechar; x.textContent = "×";
    x.addEventListener("click", function () { fechar("fechado"); });
    caixa.appendChild(x);
    document.body.appendChild(caixa);
  }
  addEventListener("appinstalled", function () { fechar("instalado"); evento("app-instalado", "App instalado"); });
  // espera 3 s: não disputa a atenção com a abertura da página
  setTimeout(function () {
    if (ios || (teste && /[?&]so=ios/.test(location.search))) mostrar("ios");
    else if (window.cronicasPedidoInstalar || teste) mostrar("android");
    else addEventListener("beforeinstallprompt", function () { setTimeout(function () { mostrar("android"); }, 0); });
  }, teste ? 300 : 3000);
})();
