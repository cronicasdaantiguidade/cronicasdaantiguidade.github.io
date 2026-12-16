/* Arte do versículo · Crônicas da Antiguidade Sagrada · v1.1 (08/12/2026: texto em PT, EN ou ES sobre as mesmas imagens)
   Só carrega no clique em "Criar arte" (biblia.js). Monta 3 artes 1080x1350 no próprio aparelho, sem servidor:
   imagem nossa (arte/indice.json + arte/img/*.webp) + o texto em IM Fell English + a paleta do canal.
   Imagem própria do versículo quando existe; senão, paisagem neutra (nunca pessoa fora do seu versículo). */
(function () {
  "use strict";
  var W = 1080, H = 1350;
  var COR = { papel: "#f5eee1", tinta: "#2a2018", tinta2: "#5c4d3f", terra: "#9e4426", linha: "#d8c9b0", creme: "#f3ead9" };
  var TXT = {
    pt: { titulo: "Arte do versículo", baixar: "Baixar", compart: "Compartilhar", outras: "Outras imagens", fechar: "Fechar", idioma: "Texto em", carregando: "Preparando as artes…", longo: "Texto longo demais para uma arte. Selecione menos versículos.", erro: "Não consegui montar as artes agora. Tente de novo.", estilos: ["Pergaminho", "Cinema", "Moldura"] },
    en: { titulo: "Verse art", baixar: "Download", compart: "Share", outras: "Other images", fechar: "Close", idioma: "Text in", carregando: "Preparing the art…", longo: "Text too long for one image. Select fewer verses.", erro: "Could not build the art right now. Try again.", estilos: ["Parchment", "Cinema", "Frame"] },
    es: { titulo: "Arte del versículo", baixar: "Descargar", compart: "Compartir", outras: "Otras imágenes", fechar: "Cerrar", idioma: "Texto en", carregando: "Preparando las artes…", longo: "Texto demasiado largo para una imagen. Seleccione menos versículos.", erro: "No pude preparar las artes ahora. Intente de nuevo.", estilos: ["Pergamino", "Cine", "Marco"] }
  };
  var BASE = document.documentElement.getAttribute("data-base") || "";
  var indice = null, dlg = null, atual = null, usadas = {};

  function pegarIndice() {
    return indice ? Promise.resolve(indice) : fetch(BASE + "arte/indice.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { indice = d; return d; });
  }
  function embaralhar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // 3 imagens: primeiro as do próprio versículo, depois paisagens neutras; evita repetir as que já apareceram
  function escolher(x) {
    var lo = x.nums[0], hi = x.nums[x.nums.length - 1];
    var proprias = indice.imgs.filter(function (m) { return m.l === x.cod && m.c === x.c && m.a <= hi && m.b >= lo; });
    var neutras = indice.imgs.filter(function (m) { return m.n && proprias.indexOf(m) < 0; });
    var nova = function (m) { return !usadas[m.f]; };
    var lista = embaralhar(proprias.filter(nova)).concat(embaralhar(neutras.filter(nova)));
    if (lista.length < 3) { usadas = {}; lista = embaralhar(proprias).concat(embaralhar(neutras)); }
    var r = lista.slice(0, 3); r.forEach(function (m) { usadas[m.f] = true; }); return r;
  }
  function carregar(src) {
    return new Promise(function (ok, falha) { var i = new Image(); i.decoding = "async"; i.onload = function () { ok(i); }; i.onerror = falha; i.src = src; });
  }
  function cobrir(g, img, x, y, w, h) {             // recorte central, sem esticar
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s;
    g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  }
  function quebrar(g, texto, larg) {
    var pal = texto.split(/\s+/), linhas = [], l = "";
    pal.forEach(function (p) { var t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; });
    if (l) linhas.push(l); return linhas;
  }
  // maior corpo de letra (entre max e min) em que o texto cabe na caixa; null se não couber nem no mínimo
  function caber(g, texto, larg, alt, max, min, fam) {
    for (var t = max; t >= min; t -= 2) {
      g.font = t + "px " + fam; var ls = quebrar(g, texto, larg), lh = Math.round(t * 1.32);
      if (ls.length * lh <= alt) return { t: t, lh: lh, ls: ls };
    }
    return null;
  }
  function escrever(g, f, x, y, cor, alinhar) {
    g.fillStyle = cor; g.textAlign = alinhar || "left"; g.textBaseline = "top";
    f.ls.forEach(function (l, i) { g.fillText(l, x, y + i * f.lh); });
  }
  var NOME_SITE = { en: "Chronicles of Sacred Antiquity", es: "Crónicas de la Antigüedad Sagrada" }[document.documentElement.getAttribute("data-lingua")] || "Crônicas da Antiguidade Sagrada";  // RP-088
  function rodape(g, x, y, cor, alinhar, versao) {
    g.textAlign = alinhar; g.textBaseline = "alphabetic"; g.fillStyle = cor;
    g.font = "26px \"IM Fell English SC\", Georgia, serif"; g.fillText(NOME_SITE, x, y);
    g.font = "20px \"Source Sans 3\", system-ui, sans-serif"; g.globalAlpha = .8; g.fillText(versao, x, y + 30); g.globalAlpha = 1;
  }
  var FAM = "\"IM Fell English\", Georgia, serif";
  var ESTILOS = [
    function pergaminho(g, img, x) {                 // imagem em cima, papel embaixo
      g.fillStyle = COR.papel; g.fillRect(0, 0, W, H);
      cobrir(g, img, 0, 0, W, 700);
      g.fillStyle = COR.terra; g.fillRect(0, 700, W, 6);
      var f = caber(g, x.corpo, W - 160, 400, 76, 28, FAM); if (!f) return false;
      var y0 = 760 + Math.max(0, (400 - f.ls.length * f.lh) / 2);
      escrever(g, f, 80, y0, COR.tinta);
      g.font = "34px \"IM Fell English SC\", Georgia, serif"; g.fillStyle = COR.terra; g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.fillText(x.ref, 80, H - 80);
      rodape(g, W - 80, H - 90, COR.tinta2, "right", x.versao);
      return true;
    },
    function cinema(g, img, x) {                     // imagem inteira, texto creme sobre o escuro de baixo
      cobrir(g, img, 0, 0, W, H);
      var gr = g.createLinearGradient(0, H * .35, 0, H);
      gr.addColorStop(0, "rgba(23,18,13,0)"); gr.addColorStop(.45, "rgba(23,18,13,.72)"); gr.addColorStop(1, "rgba(23,18,13,.92)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      var f = caber(g, x.corpo, W - 180, 500, 76, 28, FAM); if (!f) return false;
      var y0 = H - 230 - f.ls.length * f.lh;
      g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 12;
      escrever(g, f, W / 2, y0, COR.creme, "center");
      g.font = "36px \"IM Fell English SC\", Georgia, serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#e9b98f";
      g.fillText("— " + x.ref, W / 2, H - 170); g.shadowBlur = 0;
      rodape(g, W / 2, H - 80, COR.creme, "center", x.versao);
      return true;
    },
    function moldura(g, img, x) {                    // papel com a imagem emoldurada e o texto centrado
      g.fillStyle = COR.papel; g.fillRect(0, 0, W, H);
      g.strokeStyle = COR.terra; g.lineWidth = 3; g.strokeRect(40, 40, W - 80, H - 80);
      g.strokeStyle = COR.linha; g.lineWidth = 1.5; g.strokeRect(54, 54, W - 108, H - 108);
      cobrir(g, img, 100, 100, W - 200, 520);
      var f = caber(g, x.corpo, W - 240, 430, 70, 26, FAM); if (!f) return false;
      var y0 = 670 + Math.max(0, (430 - f.ls.length * f.lh) / 2);
      escrever(g, f, W / 2, y0, COR.tinta, "center");
      g.font = "34px \"IM Fell English SC\", Georgia, serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = COR.terra;
      g.fillText(x.ref, W / 2, H - 170);
      rodape(g, W / 2, H - 112, COR.tinta2, "center", x.versao);
      return true;
    }
  ];
  function estilo() {
    if (document.getElementById("arte-estilo")) return;
    var s = document.createElement("style"); s.id = "arte-estilo";
    s.textContent = ".arte-dlg{border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:14px;padding:20px 22px;width:min(1240px,96vw);max-height:94vh;overflow:auto}" +
      ".arte-dlg::backdrop{background:rgba(20,14,8,.6)}.arte-dlg h2{font-family:var(--pena);font-weight:400;margin:0 0 4px;font-size:1.7rem}" +
      ".arte-dlg .arte-ref{color:var(--ink2);margin:0 0 14px}.arte-grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}" +
      ".arte-grade figure{margin:0;display:flex;flex-direction:column;gap:8px}.arte-grade canvas{width:100%;height:auto;aspect-ratio:4/5;border-radius:8px;border:1px solid var(--line);background:var(--panel2)}" +
      ".arte-grade figcaption{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.arte-grade figcaption b{font-family:var(--pena-sc);font-weight:400;margin-right:auto}" +
      ".arte-dlg button{font:600 .95rem var(--texto);border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:999px;padding:8px 14px;cursor:pointer}" +
      ".arte-dlg button.forte{background:var(--terra);border-color:var(--terra);color:#fff}.arte-topo{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}" +
      ".arte-idiomas{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 14px}.arte-idiomas span{font:600 .9rem var(--texto);color:var(--ink2);margin-right:2px}" +
      ".arte-dlg .arte-idiomas button[aria-pressed=true]{background:var(--ink);color:var(--paper);border-color:var(--ink)}" +
      ".arte-aviso{color:var(--ink2);padding:24px 0}@media (max-width:820px){.arte-grade{grid-template-columns:1fr}.arte-grade canvas{max-width:420px;margin:0 auto}}";
    document.head.appendChild(s);
  }
  // RP-027: nada fica selecionado na Arte (nem o cursor de texto que o clique deixa, que abre o mini menu do Edge)
  function limparSelecao() { var s = window.getSelection && window.getSelection(); if (s && s.rangeCount) s.removeAllRanges(); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function nomeArquivo(x, i) { return ("cronicas-" + x.cod + "-" + x.c + "-" + x.nums[0] + (x.nums.length > 1 ? "-" + x.nums[x.nums.length - 1] : "") + "-" + (x.l || "pt") + "-" + (i + 1) + ".jpg").toLowerCase(); }

  var IDIOMAS = [["pt", "Português"], ["en", "English"], ["es", "Español"]];
  function montar(novas) {               // novas = sortear outras imagens; sem isso, refaz o texto sobre as mesmas
    var x = atual, t = TXT[x.ui] || TXT.pt, grade = dlg.querySelector(".arte-grade");
    grade.textContent = ""; grade.appendChild(el("p", "arte-aviso", t.carregando));
    dlg.querySelector(".arte-ref").textContent = x.ref + " · " + x.versao;
    [].forEach.call(dlg.querySelectorAll(".arte-idiomas button"), function (b) { b.setAttribute("aria-pressed", b.value === x.l ? "true" : "false"); });
    var fontes = ["48px \"IM Fell English\"", "30px \"IM Fell English SC\"", "20px \"Source Sans 3\""].map(function (f) { return document.fonts ? document.fonts.load(f) : Promise.resolve(); });
    return Promise.all([pegarIndice()].concat(fontes)).then(function () {
      if (!novas && x.imgs) return x.imgs;
      var esc = escolher(x);
      return Promise.all(esc.map(function (m) { return carregar(BASE + "arte/img/" + m.f); }));
    }).then(function (imgs) {
      x.imgs = imgs;
      grade.textContent = "";
      var feitas = 0;
      imgs.forEach(function (img, i) {
        var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        var g = cv.getContext("2d");
        if (!ESTILOS[i](g, img, x)) return;
        feitas++;
        cv.setAttribute("role", "img"); cv.setAttribute("aria-label", t.estilos[i] + ": " + x.ref);
        var fig = el("figure"), cap = el("figcaption"); cap.appendChild(el("b", null, t.estilos[i]));
        var bx = el("button", "forte", t.baixar);
        bx.onclick = function () { cv.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nomeArquivo(x, i); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }, "image/jpeg", .9); };
        cap.appendChild(bx);
        if (navigator.canShare) {
          var bs = el("button", null, t.compart);
          bs.onclick = function () {
            cv.toBlob(function (b) {
              var arq = new File([b], nomeArquivo(x, i), { type: "image/jpeg" });
              if (navigator.canShare({ files: [arq] })) navigator.share({ files: [arq], title: x.ref, text: x.ref + " · " + x.url }).catch(function () {});
              else bx.click();
            }, "image/jpeg", .9);
          };
          cap.appendChild(bs);
        }
        fig.appendChild(cv); fig.appendChild(cap); grade.appendChild(fig);
      });
      if (!feitas) grade.appendChild(el("p", "arte-aviso", t.longo));
    }).catch(function () { grade.textContent = ""; grade.appendChild(el("p", "arte-aviso", t.erro)); });
  }

  function abrir(x) {
    estilo(); atual = x;
    var t = TXT[x.ui] || TXT.pt;
    if (!dlg) {
      dlg = el("dialog", "arte-dlg"); dlg.setAttribute("aria-labelledby", "arte-titulo");
      var h = el("h2", null, t.titulo); h.id = "arte-titulo"; dlg.appendChild(h);
      dlg.appendChild(el("p", "arte-ref"));
      var ids = el("div", "arte-idiomas"); ids.setAttribute("role", "group"); ids.setAttribute("aria-label", t.idioma);
      ids.appendChild(el("span", null, t.idioma));
      IDIOMAS.forEach(function (p) {
        var b = el("button", null, p[1]); b.type = "button"; b.value = p[0]; b.setAttribute("lang", p[0]);
        b.onclick = function () {
          if (atual.l === p[0] || !atual.trechoEm) return;
          atual.trechoEm(p[0]).then(function (r) { atual.l = r.l; atual.corpo = r.corpo; atual.ref = r.ref; atual.versao = r.versao; montar(false); });
        };
        ids.appendChild(b);
      });
      dlg.appendChild(ids);
      dlg.appendChild(el("div", "arte-grade"));
      var topo = el("div", "arte-topo"), outras = el("button", null, t.outras), fechar = el("button", null, t.fechar);
      outras.onclick = function () { montar(true); }; fechar.onclick = function () { dlg.close(); };
      topo.appendChild(outras); topo.appendChild(fechar); dlg.appendChild(topo);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); limparSelecao(); });
      dlg.addEventListener("close", limparSelecao);
      /* 12/12 (S05): o foco ao abrir cai num ponto invisível (0 × 0), não no botão "Português": o destaque de foco
         do Chrome (acessibilidade) não desenha mais o retângulo na tela. Tab continua indo aos botões. */
      var ancora = document.createElement("span");
      ancora.setAttribute("tabindex", "-1"); ancora.setAttribute("autofocus", "");
      ancora.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;outline:none";
      dlg.insertBefore(ancora, dlg.firstChild);
      document.body.appendChild(dlg);
    }
    usadas = {};
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    limparSelecao();
    montar(true);
  }
  window.CronicasArte = { abrir: abrir };
})();
