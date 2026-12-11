/* Bíblia falada · Crônicas da Antiguidade Sagrada · v0.4.1 (11/12/2026, F1.9 · D40)
   v0.4: o Paulo testou no app (11/12): "ouvir" não tinha pausa nem parada, apertar de novo recomeçava o capítulo e
         seguia sozinho para o próximo versículo. Agora:
         · um botão só ▶/⏸: tocar e pausar; a pausa guarda o lugar (o mesmo versículo, no mesmo segundo);
         · ⏹ parar: para e volta ao começo do capítulo;
         · "Seguir sozinho" (aparece com o áudio em andamento): quando ligado, ao fim de um versículo toca o próximo. DESLIGADO por padrão; a escolha fica
           guardada no aparelho (localStorage "cronicas-audio-seguir"). Desligado, toca um versículo e para, pronto
           para o próximo (o ▶ seguinte continua dali);
         · com áudio em andamento, os controles flutuam no alto da tela, logo abaixo da barra do leitor (não somem ao
           rolar), e o lugar deles no texto fica guardado (sem troca de layout).
   v0.3: tira a vaga do botão sem troca de layout. v0.2: se um versículo falhar ao baixar, segue para o próximo.
   Ideia do Paulo: um áudio POR VERSÍCULO, na voz do Cronista. O botão só aparece quando o capítulo está COMPLETO.
   Manifesto: audio/indice.json · arquivo: <base><lingua>/<voz>/<COD>/<cap>/<vers>.<ext> */
(function () {
  "use strict";
  var BASE = document.documentElement.getAttribute("data-base") || "";
  var TXT = {
    pt: { cap: "Ouvir capítulo", ouvir: "Ouvir", pausar: "Pausar", seguir: "Continuar", parar: "Parar e voltar ao começo", seguirSo: "Seguir sozinho",
          seguirDica: "Ao terminar um versículo, tocar o próximo", vers: "Versículo", controles: "Áudio do capítulo" },
    en: { cap: "Listen to chapter", ouvir: "Listen", pausar: "Pause", seguir: "Resume", parar: "Stop and go back to the start", seguirSo: "Keep going",
          seguirDica: "When a verse ends, play the next one", vers: "Verse", controles: "Chapter audio" },
    es: { cap: "Escuchar capítulo", ouvir: "Escuchar", pausar: "Pausar", seguir: "Continuar", parar: "Detener y volver al inicio", seguirSo: "Seguir solo",
          seguirDica: "Al terminar un versículo, tocar el siguiente", vers: "Versículo", controles: "Audio del capítulo" }
  };
  var CH_SEGUIR = "cronicas-audio-seguir";
  var man = null, atual = null, som = null, painel = null, lugar = null, ui = "pt";
  var $ = function (id) { return document.getElementById(id); };
  var ICONE = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    pausa: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="5.5" width="4" height="13" rx="1" fill="currentColor"/><rect x="13.5" y="5.5" width="4" height="13" rx="1" fill="currentColor"/></svg>',
    parar: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/></svg>'
  };
  function lerSeguir() { try { return localStorage.getItem(CH_SEGUIR) === "1"; } catch (e) { return false; } }
  function gravarSeguir(v) { try { localStorage.setItem(CH_SEGUIR, v ? "1" : "0"); } catch (e) {} }

  function manifesto() {
    return man ? Promise.resolve(man) : fetch(BASE + "audio/indice.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { man = d; return d; });
  }
  function url(c, v) { return (man.base || BASE + "audio/") + c.l + "/" + c.voz + "/" + c.cod + "/" + c.c + "/" + v + "." + c.ext; }
  function marcar(v, rolar) {
    [].forEach.call(document.querySelectorAll(".verso.tocando"), function (e) { e.classList.remove("tocando"); });
    var e = v && $("v" + v); if (e) { e.classList.add("tocando"); if (rolar) e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  function garantirSom() {
    if (som) return som;
    som = new Audio(); som.preload = "none";
    som.addEventListener("ended", function () {
      if (!atual) return;
      if (atual.v >= atual.n) return parar();                       // fim do capítulo: volta ao começo
      if (lerSeguir()) return tocar(atual.v + 1);
      atual.v += 1; atual.carregado = false; atual.tocando = false; marcar(atual.v, false); desenhar();   // parado no próximo
    });
    som.addEventListener("error", function () {
      if (!atual || !som.getAttribute("src")) return;
      if (lerSeguir() && atual.v < atual.n) tocar(atual.v + 1); else { atual.tocando = false; desenhar(); }
    });
    som.addEventListener("play", function () { if (atual) { atual.tocando = true; desenhar(); } });
    som.addEventListener("pause", function () { if (atual && !som.ended) { atual.tocando = false; desenhar(); } });
    return som;
  }
  // toca o versículo v desde o começo
  function tocar(v) {
    if (!atual) return;
    if (v < 1 || v > atual.n) return parar();
    garantirSom(); atual.v = v; atual.carregado = true; marcar(v, true);
    som.src = url(atual, v); som.play().catch(function () { if (atual) { atual.tocando = false; desenhar(); } });
    if (v < atual.n && lerSeguir()) { var p = new Audio(); p.preload = "auto"; p.src = url(atual, v + 1); }   // sem silêncio entre versículos
    atual.tocando = true; desenhar();
  }
  // ▶/⏸: um botão só
  function alternar() {
    if (!atual) return;
    if (atual.tocando) { som.pause(); atual.tocando = false; desenhar(); return; }      // pausa: guarda versículo e segundo
    if (atual.carregado && som && som.getAttribute("src") && !som.ended) { som.play().catch(function () {}); atual.tocando = true; desenhar(); return; }
    tocar(atual.v || 1);
  }
  // ⏹: para e volta ao começo
  function parar() {
    if (som) { som.pause(); som.removeAttribute("src"); try { som.load(); } catch (e) {} }
    marcar(null); if (atual) { atual.v = 0; atual.tocando = false; atual.carregado = false; }
    desenhar();
  }
  // flutuando, os controles ficam logo abaixo da barra do leitor (que gruda no alto); por transform, sem troca de layout
  var barraLeitor = null, pedido = 0;
  function posicionar() {
    pedido = 0;
    if (!painel || !painel.classList.contains("flutua")) return;
    barraLeitor = barraLeitor || document.querySelector(".barra-leitor");
    var y = 0, b = barraLeitor && barraLeitor.getBoundingClientRect();
    if (b && b.bottom > 0 && b.top < innerHeight * 0.5) y = Math.max(0, Math.round(b.bottom - 2));
    painel.style.transform = "translate(-50%," + y + "px)";
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(posicionar); }
  addEventListener("scroll", agendar, { passive: true }); addEventListener("resize", agendar);
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function botao(cls, icone, rotulo, aria) {
    var b = el("button", cls); b.type = "button"; b.innerHTML = icone; if (rotulo) b.appendChild(el("span", null, rotulo));
    if (aria) { b.setAttribute("aria-label", aria); b.title = aria; }
    return b;
  }
  function desenhar() {
    var t = TXT[ui] || TXT.pt;
    if (!painel) return;
    if (!atual) { painel.textContent = ""; painel.hidden = true; painel.classList.remove("flutua"); lugar.style.minHeight = ""; return; }
    var emCurso = atual.v > 0;                                      // tocando ou pausado no meio do capítulo
    // guarda a altura do lugar antes de flutuar: o texto não sobe quando os controles saem para o alto da tela
    if (emCurso && !painel.classList.contains("flutua")) lugar.style.minHeight = lugar.offsetHeight + "px";
    painel.textContent = ""; painel.hidden = false;
    painel.classList.toggle("flutua", emCurso);
    if (!emCurso) { lugar.style.minHeight = ""; painel.style.transform = ""; } else posicionar();
    var rot = atual.tocando ? t.pausar : (emCurso ? t.seguir : t.cap);
    var b = botao("audio-cap", atual.tocando ? ICONE.pausa : ICONE.play, rot);
    b.onclick = alternar; painel.appendChild(b);
    if (emCurso) {
      var s = botao("audio-parar", ICONE.parar, null, t.parar); s.onclick = parar; painel.appendChild(s);
      var onde = el("span", "audio-onde"); onde.appendChild(el("span", "audio-vers", t.vers + " ")); onde.appendChild(document.createTextNode(atual.v + "/" + atual.n)); painel.appendChild(onde);
      // a opção só aparece com o áudio em andamento: antes disso o painel tem o tamanho da vaga (sem troca de layout)
      var sg = el("button", "audio-seguir", t.seguirSo); sg.type = "button"; sg.title = t.seguirDica;
      sg.setAttribute("aria-pressed", lerSeguir() ? "true" : "false");
      sg.onclick = function () { gravarSeguir(!lerSeguir()); desenhar(); };
      painel.appendChild(sg);
    }
  }
  function botaoBarra() {                           // "Ouvir" na barra dos versículos selecionados: toca o 1º selecionado
    var barra = $("acoes-versos"); if (!barra) return;
    var b = barra.querySelector(".acao-ouvir");
    if (!atual) { if (b) b.remove(); return; }
    if (b) return;
    var ir = function () { var s = window.CronicasBiblia ? window.CronicasBiblia.selecionados() : []; if (s.length) tocar(s[0]); };
    if (window.CronicasBarra) {                      // 11/12/2026 (F1.10 B): só ícone, nome na dica, antes do separador
      b = window.CronicasBarra.botao("ouvir", (TXT[ui] || TXT.pt).ouvir, ir);
      var m = barra.querySelector(".bv-linha .acao-marcar");
      if (m) m.parentNode.insertBefore(b, m); else window.CronicasBarra.antesDoSeparador(b);
      return;
    }
    b = el("button", "acao-ouvir", (TXT[ui] || TXT.pt).ouvir); b.type = "button"; b.onclick = ir;
    barra.insertBefore(b, barra.querySelector(".acao-limpar"));
  }
  // chamado pelo biblia.js depois de desenhar cada capítulo
  function preparar(o) {
    ui = o.ui || "pt";
    if (!painel) {
      lugar = el("div", "audio-lugar");
      painel = el("div", "audio-painel"); painel.hidden = true; painel.setAttribute("role", "group"); painel.setAttribute("aria-label", (TXT[ui] || TXT.pt).controles);
      lugar.appendChild(painel);                     // entra no DOM só junto com a saída da vaga (abaixo)
    }
    // o mesmo capítulo desenhado de novo (lado a lado, versículo marcado...) não interrompe o que está tocando
    if (atual && atual.l === o.l && atual.cod === o.cod && atual.c === o.c) { if (atual.v) marcar(atual.v, false); desenhar(); botaoBarra(); return Promise.resolve(); }
    parar(); atual = null;
    return manifesto().then(function (m) {
      var cap = m.capitulos[o.l + "/" + o.cod + "/" + o.c]; if (!cap) return;
      var voz = Object.keys(m.vozes).filter(function (k) { return cap[k] && cap[k].n >= o.n; })[0]; if (!voz) return;
      atual = { l: o.l, cod: o.cod, c: o.c, voz: voz, n: cap[voz].n, ext: cap[voz].ext || "mp3", v: 0, tocando: false, carregado: false };
    }).catch(function () {}).then(function () {
      // v0.3: a vaga guardada pelo <head> sai no mesmo instante em que o botão entra (sem empurrar o texto)
      var vg = document.querySelector(".audio-vaga");
      if (!lugar.isConnected) { if (vg) vg.replaceWith(lugar); else { var tit = $("titulo"); if (tit) tit.insertAdjacentElement("afterend", lugar); } }
      else if (vg) vg.remove();
      desenhar(); botaoBarra();
    });
  }
  if (!document.getElementById("audio-estilo")) {
    var s = document.createElement("style"); s.id = "audio-estilo";
    s.textContent = ".audio-painel{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;justify-content:center;margin:6px 0 18px}.audio-painel[hidden]{display:none}" +
      ".audio-painel button{display:inline-flex;align-items:center;gap:6px;font:600 .95rem var(--texto);border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:999px;box-sizing:border-box;height:40px;padding:0 16px;cursor:pointer}" +
      ".audio-painel button svg{width:1.05em;height:1.05em;flex:none}" +
      ".audio-painel .audio-cap{background:var(--indigo);border-color:var(--indigo);color:var(--sobre)}" +
      ".audio-painel .audio-parar{padding:0 11px}" +
      ".audio-painel .audio-seguir{color:var(--ink2)}" +
      ".audio-painel .audio-seguir::before{content:'';width:.9em;height:.9em;border:1.5px solid currentColor;border-radius:3px;box-sizing:border-box}" +
      ".audio-painel .audio-seguir[aria-pressed=true]{color:var(--indigo);border-color:var(--indigo)}" +
      ".audio-painel .audio-seguir[aria-pressed=true]::before{background:var(--indigo);box-shadow:inset 0 0 0 2px var(--paper)}" +
      ".audio-painel .audio-onde{font:600 .85rem var(--texto);color:var(--ink3)}" +
      // em andamento: flutua no alto da tela, sem empurrar nada (posição fixa; o .audio-lugar guarda a altura)
      ".audio-painel.flutua{position:fixed;top:max(8px,env(safe-area-inset-top,0px));left:50%;transform:translate(-50%,0);z-index:25;margin:0;width:max-content;max-width:calc(100vw - 24px);" +
      "background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--indigo);border-radius:12px;padding:8px 10px;box-shadow:0 14px 34px -16px rgba(0,0,0,.55)}" +
      "@media(max-width:480px){.audio-painel.flutua{gap:6px 8px;padding:7px 8px}.audio-painel.flutua button{height:38px;padding:0 12px;font-size:.9rem}.audio-painel.flutua .audio-parar{padding:0 10px}.audio-painel.flutua .audio-vers{display:none}}" +
      ".verso.tocando{background:color-mix(in srgb,var(--terra) 16%,transparent);border-radius:4px}";
    document.head.appendChild(s);
  }
  window.CronicasAudio = { preparar: preparar, parar: parar };
})();
