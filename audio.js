/* Bíblia falada · Crônicas da Antiguidade Sagrada · v0.3 (10/12/2026: tira a vaga do botão sem troca de layout) · v0.2 (09/12/2026) · LIGADA (Gênesis 1 a 6, PT/EN/ES)
   v0.2: se um versículo falhar ao baixar, segue para o próximo em vez de parar mudo.
   Liga e desliga em biblia.js (AUDIO_LIGADO). Desligada, ninguém baixa este arquivo.
   Ideia do Paulo: um áudio POR VERSÍCULO, na voz do Cronista. Clicar num versículo e "Ouvir" toca aquele versículo e
   segue sozinho para o próximo até a pessoa parar; "Ouvir capítulo" começa do 1. O botão só aparece quando o
   capítulo está COMPLETO na voz escolhida (regra do Paulo: nada pela metade).

   Manifesto: audio/indice.json
   { "v":1, "base":"<endereço do armazenamento de áudio, com / no fim>",
     "vozes": { "cronista": { "pt":"Cronista", "en":"The Chronicler", "es":"El Cronista" } },
     "capitulos": { "pt/GEN/1": { "cronista": { "n":31, "ext":"mp3" } } } }
   Arquivo de cada versículo: <base><lingua>/<voz>/<COD>/<cap>/<vers>.<ext>   (ex.: pt/cronista/GEN/1/3.mp3)
   Um capítulo entra no manifesto só quando tem os n versículos gravados e conferidos (script: site_ferramentas/gerar_audio_indice.py). */
(function () {
  "use strict";
  var BASE = document.documentElement.getAttribute("data-base") || "";
  var TXT = {
    pt: { cap: "Ouvir capítulo", ouvir: "Ouvir", pausar: "Pausar", seguir: "Continuar", parar: "Parar", voz: "Voz" },
    en: { cap: "Listen to chapter", ouvir: "Listen", pausar: "Pause", seguir: "Resume", parar: "Stop", voz: "Voice" },
    es: { cap: "Escuchar capítulo", ouvir: "Escuchar", pausar: "Pausar", seguir: "Continuar", parar: "Detener", voz: "Voz" }
  };
  var man = null, atual = null, som = null, painel = null, ui = "pt";
  var $ = function (id) { return document.getElementById(id); };

  function manifesto() {
    return man ? Promise.resolve(man) : fetch(BASE + "audio/indice.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { man = d; return d; });
  }
  function url(c, v) { return (man.base || BASE + "audio/") + c.l + "/" + c.voz + "/" + c.cod + "/" + c.c + "/" + v + "." + c.ext; }
  function marcar(v) {
    [].forEach.call(document.querySelectorAll(".verso.tocando"), function (e) { e.classList.remove("tocando"); });
    var e = v && $("v" + v); if (e) { e.classList.add("tocando"); e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  function tocar(v) {
    if (!atual || v > atual.n) return parar();
    atual.v = v; marcar(v);
    if (!som) { som = new Audio(); som.preload = "none"; som.addEventListener("ended", function () { if (atual) tocar(atual.v + 1); });
      som.addEventListener("error", function () { if (atual && atual.v && som.getAttribute("src")) tocar(atual.v + 1); });
      ["play", "pause"].forEach(function (ev) { som.addEventListener(ev, function () { desenharPainel(!!(atual && atual.v)); }); }); }
    som.src = url(atual, v); som.play().catch(function () {});
    // o próximo versículo já começa a baixar, para não haver silêncio entre eles
    if (v < atual.n) { var p = new Audio(); p.preload = "auto"; p.src = url(atual, v + 1); }
    desenharPainel(true);
  }
  function parar() { if (som) { som.pause(); som.removeAttribute("src"); } marcar(null); if (atual) atual.v = 0; desenharPainel(false); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function desenharPainel(tocando) {
    var t = TXT[ui] || TXT.pt;
    if (!painel) return;
    painel.textContent = "";
    if (!atual) { painel.hidden = true; return; }
    painel.hidden = false;
    var b = el("button", "audio-cap", tocando ? (som && som.paused ? t.seguir : t.pausar) : t.cap); b.type = "button";
    b.onclick = function () {
      if (!tocando) return tocar(1);
      if (som.paused) som.play().catch(function () {}); else som.pause();
    };
    painel.appendChild(b);
    if (tocando) { var s = el("button", "audio-parar", t.parar); s.type = "button"; s.onclick = parar; painel.appendChild(s); }
  }
  function botaoBarra() {                           // "Ouvir" na barra dos versículos selecionados
    var barra = $("acoes-versos"); if (!barra) return;
    var b = barra.querySelector(".acao-ouvir");
    if (!atual) { if (b) b.remove(); return; }
    if (b) return;
    b = el("button", "acao-ouvir", (TXT[ui] || TXT.pt).ouvir); b.type = "button";
    b.onclick = function () { var s = window.CronicasBiblia ? window.CronicasBiblia.selecionados() : []; if (s.length) tocar(s[0]); };
    barra.insertBefore(b, barra.querySelector(".acao-limpar"));
  }
  // chamado pelo biblia.js depois de desenhar cada capítulo
  function preparar(o) {
    ui = o.ui || "pt"; parar(); atual = null;
    if (!painel) { painel = el("div", "audio-painel"); painel.hidden = true; var tit = $("titulo"); if (tit) tit.insertAdjacentElement("afterend", painel); }
    return manifesto().then(function (m) {
      var cap = m.capitulos[o.l + "/" + o.cod + "/" + o.c]; if (!cap) return;
      var voz = Object.keys(m.vozes).filter(function (k) { return cap[k] && cap[k].n >= o.n; })[0]; if (!voz) return;
      atual = { l: o.l, cod: o.cod, c: o.c, voz: voz, n: cap[voz].n, ext: cap[voz].ext || "mp3", v: 0 };
    }).catch(function () {}).then(function () {
      // 10/12/2026 (F1.8): a vaga guardada pelo <head> sai no mesmo instante em que o botão entra (sem empurrar o texto)
      var vg = document.querySelector(".audio-vaga"); if (vg) vg.remove();
      desenharPainel(false); botaoBarra();
    });
  }
  if (!document.getElementById("audio-estilo")) {
    var s = document.createElement("style"); s.id = "audio-estilo";
    s.textContent = ".audio-painel{display:flex;gap:10px;justify-content:center;margin:6px 0 18px}.audio-painel[hidden]{display:none}" +
      ".audio-painel button{font:600 .95rem var(--texto);border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:999px;padding:8px 16px;cursor:pointer}" +
      ".audio-painel .audio-cap{background:var(--indigo);border-color:var(--indigo);color:var(--sobre)}" +
      ".verso.tocando{background:color-mix(in srgb,var(--terra) 16%,transparent);border-radius:4px}";
    document.head.appendChild(s);
  }
  window.CronicasAudio = { preparar: preparar, parar: parar };
})();
