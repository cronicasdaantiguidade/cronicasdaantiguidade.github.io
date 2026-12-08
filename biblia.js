/* Leitor da Bíblia · Crônicas da Antiguidade Sagrada · v1.1 (08/12/2026: rótulos no idioma da página; Bíblia padrão = idioma da página)
   Dados: biblia/<pt|en|es>/indice.json e biblia/<lingua>/<COD>.json, carregados sob demanda.
   Endereço: biblia.html#pt/gen/1 (ou #pt/gen/1/16 para marcar o versículo; #pt+en/... para lado a lado). */
(function () {
  "use strict";
  var LINGUAS = ["pt", "en", "es"];
  var ROTULO = { pt: "Português", en: "English", es: "Español" };
  var TXT = {
    pt: { idioma: "Idioma", livro: "Livro", irpara: "Ir para", leitura: "Leitura", ir: "Ir", lado: "Lado a lado", ph: "Jo 3.16", cap: "Capítulo", at: "Antigo Testamento", nt: "Novo Testamento", nao: "Não achei essa referência. Tente, por exemplo, Jo 3.16 ou Salmos 23.", erro: "Não consegui abrir este livro agora. Confira a conexão e tente de novo." },
    en: { idioma: "Language", livro: "Book", irpara: "Go to", leitura: "Reading", ir: "Go", lado: "Side by side", ph: "John 3:16", cap: "Chapter", at: "Old Testament", nt: "New Testament", nao: "Reference not found. Try, for example, John 3:16 or Psalm 23.", erro: "Could not open this book right now. Check the connection and try again." },
    es: { idioma: "Idioma", livro: "Libro", irpara: "Ir a", leitura: "Lectura", ir: "Ir", lado: "Lado a lado", ph: "Jn 3.16", cap: "Capítulo", at: "Antiguo Testamento", nt: "Nuevo Testamento", nao: "No encontré esa referencia. Pruebe, por ejemplo, Jn 3.16 o Salmos 23.", erro: "No pude abrir este libro ahora. Revise la conexión e intente de nuevo." }
  };
  var RAIZ = document.documentElement;
  var BASE = RAIZ.getAttribute("data-base") || "";               // "../" nas páginas /en/ e /es/
  var UI = LINGUAS.indexOf(RAIZ.getAttribute("data-lingua")) >= 0 ? RAIZ.getAttribute("data-lingua") : "pt"; // idioma da página
  var NOME_BIBLIA = { pt: "Bíblia", en: "Bible", es: "Biblia" };
  var CAPITULAR = /^(JEHOVÁ|DIOS|SEÑOR|JESÚS|CRISTO|YO|EL|LA)$/; // não mexer nestas palavras
  var indices = {}, livros = {}, estado = { l: UI, l2: null, cod: "GEN", c: 1, v: null };
  var $ = function (id) { return document.getElementById(id); };

  function pegar(url) {
    return fetch(url, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function indice(l) { return indices[l] ? Promise.resolve(indices[l]) : pegar(BASE + "biblia/" + l + "/indice.json").then(function (d) { indices[l] = d; return d; }); }
  function livro(l, cod) {
    var k = l + "/" + cod;
    return livros[k] ? Promise.resolve(livros[k]) : pegar(BASE + "biblia/" + k + ".json").then(function (d) { livros[k] = d; return d; });
  }
  function semAcento(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function chave(s) { return semAcento(String(s)).toLowerCase().replace(/[\s.]/g, ""); }

  // ---------- busca por referência ----------
  function acharLivro(nome, prefer) {
    var k = chave(nome); if (!k) return null;
    var exata = String(nome).toLowerCase().replace(/[\s.]/g, "");  // com acento: "Jó" não é "Jo"
    var ordem = [prefer].concat(LINGUAS.filter(function (x) { return x !== prefer; }));
    var crua = function (s) { return String(s).toLowerCase().replace(/[\s.]/g, ""); };
    for (var i = 0; i < ordem.length; i++) {
      var ind = indices[ordem[i]]; if (!ind) continue;
      for (var j = 0; j < ind.livros.length; j++) {
        var b = ind.livros[j];
        if (crua(b.nome) === exata || crua(b.abrev) === exata || crua(b.cod) === exata) return b.cod;
      }
    }
    for (i = 0; i < ordem.length; i++) {
      ind = indices[ordem[i]]; if (!ind) continue;
      for (j = 0; j < ind.livros.length; j++) {
        b = ind.livros[j];
        if (chave(b.nome) === k || chave(b.abrev) === k) return b.cod;
      }
    }
    for (i = 0; i < ordem.length; i++) {           // começo do nome: "gene" → Gênesis
      ind = indices[ordem[i]]; if (!ind) continue;
      for (j = 0; j < ind.livros.length; j++) {
        b = ind.livros[j];
        if (k.length >= 3 && chave(b.nome).indexOf(k) === 0) return b.cod;
      }
    }
    return null;
  }
  function lerReferencia(txt) {
    var m = String(txt).trim().match(/^(.+?)\s*(\d+)(?:\s*[.:,]\s*(\d+))?\s*$/);
    var nome, c = 1, v = null;
    if (m && /\D/.test(m[1].replace(/^\d\s*/, ""))) { nome = m[1]; c = +m[2]; v = m[3] ? +m[3] : null; }
    else { nome = txt; }
    var cod = acharLivro(nome, estado.l);
    return cod ? { cod: cod, c: c, v: v } : null;
  }

  // ---------- desenho ----------
  function infoLivro(l, cod) { var ind = indices[l]; for (var i = 0; i < ind.livros.length; i++) if (ind.livros[i].cod === cod) return { b: ind.livros[i], i: i }; return null; }
  function encherLivros() {
    var ind = indices[estado.l], sel = $("livro"), t = TXT[UI];
    sel.textContent = "";
    [["AT", t.at], ["NT", t.nt]].forEach(function (g) {
      var og = document.createElement("optgroup"); og.label = g[1];
      ind.livros.forEach(function (b) { if (b.t === g[0]) { var o = document.createElement("option"); o.value = b.cod; o.textContent = b.nome; og.appendChild(o); } });
      sel.appendChild(og);
    });
    sel.value = estado.cod;
  }
  function encherCaps() {
    var b = infoLivro(estado.l, estado.cod).b, sel = $("cap");
    sel.textContent = "";
    for (var c = 1; c <= b.caps; c++) { var o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o); }
    sel.value = estado.c;
    var t = TXT[UI];
    Array.prototype.forEach.call(document.querySelectorAll("[data-rot]"), function (e) { e.textContent = t[e.getAttribute("data-rot")]; });
    $("ref").placeholder = t.ph;
  }
  function textoVerso(l, n, t) {
    if (l === "es" && n === 1) { // capitular da edição de 1909: "EN el principio" → "En el principio"
      var m = t.match(/^((?:[A-ZÁÉÍÓÚÑ]\s)?)([A-ZÁÉÍÓÚÑ]{2,})(\s+[a-záéíóúñ])/);
      if (m && !CAPITULAR.test(m[2])) {
        var pal = m[1] ? m[2].toLowerCase() : m[2].charAt(0) + m[2].slice(1).toLowerCase();
        t = m[1] + pal + t.slice(m[1].length + m[2].length);
      }
    }
    return t;
  }
  function capDe(d, c) { for (var i = 0; i < d.capitulos.length; i++) if (d.capitulos[i].c === c) return d.capitulos[i]; return null; }
  function versoEl(l, par) {
    var s = document.createElement("span"); s.className = "verso"; s.id = (l === estado.l ? "v" : "v2-") + par[0]; s.setAttribute("lang", l);
    var n = document.createElement("sup"); n.textContent = par[0];
    s.appendChild(n); s.appendChild(document.createTextNode(" " + textoVerso(l, par[0], par[1]) + " "));
    return s;
  }
  function desenhar() {
    var l = estado.l, l2 = estado.l2, cod = estado.cod, c = estado.c, alvo = $("texto");
    var pedidos = [livro(l, cod)]; if (l2) pedidos.push(Promise.all([indice(l2), livro(l2, cod)]));
    alvo.setAttribute("aria-busy", "true");
    return Promise.all(pedidos).then(function (r) {
      var d = r[0], cap = capDe(d, c) || d.capitulos[0]; estado.c = cap.c;
      var info = infoLivro(l, cod);
      $("titulo").textContent = info.b.nome + " " + cap.c;
      $("versao-nome").textContent = indices[l].nome + (l2 ? " · " + indices[l2].nome : "");
      document.title = info.b.nome + " " + cap.c + " · " + NOME_BIBLIA[UI] + " · Crônicas da Antiguidade Sagrada";
      alvo.textContent = "";
      alvo.className = "texto" + (l2 ? " duplo" : "");
      if (!l2) {
        var p = document.createElement("p"); p.setAttribute("lang", l);
        cap.v.forEach(function (par) { p.appendChild(versoEl(l, par)); });
        alvo.appendChild(p);
      } else {
        var cap2 = capDe(r[1][1], cap.c), mapa = {};
        if (cap2) cap2.v.forEach(function (par) { mapa[par[0]] = par; });
        var h = document.createElement("div"); h.className = "linha cab-duplo";
        [l, l2].forEach(function (x) { var e = document.createElement("div"); e.className = "eyebrow"; e.textContent = ROTULO[x]; h.appendChild(e); });
        alvo.appendChild(h);
        cap.v.forEach(function (par) {
          var linha = document.createElement("div"); linha.className = "linha";
          var a = document.createElement("div"); a.appendChild(versoEl(l, par));
          var b = document.createElement("div"); if (mapa[par[0]]) b.appendChild(versoEl(l2, mapa[par[0]]));
          linha.appendChild(a); linha.appendChild(b); alvo.appendChild(linha);
        });
      }
      encherLivros(); encherCaps();
      $("lingua").value = l;
      var lb = $("ladoalado"); lb.setAttribute("aria-pressed", l2 ? "true" : "false"); $("lingua2").hidden = !l2; if (l2) $("lingua2").value = l2;
      setas(info); creditos();
      alvo.removeAttribute("aria-busy");
      if (estado.v) {
        var e = document.getElementById("v" + estado.v);
        if (e) { e.classList.add("marcado"); e.scrollIntoView({ block: "center" }); }
      }
    }).catch(function () { alvo.textContent = ""; var p = document.createElement("p"); p.className = "aviso"; p.textContent = TXT[UI].erro; alvo.appendChild(p); });
  }
  function vizinho(info, passo) {
    var ind = indices[estado.l], c = estado.c + passo, i = info.i;
    if (c < 1) { i -= 1; if (i < 0) return null; c = ind.livros[i].caps; }
    else if (c > info.b.caps) { i += 1; if (i >= ind.livros.length) return null; c = 1; }
    return { cod: ind.livros[i].cod, nome: ind.livros[i].nome, c: c };
  }
  function setas(info) {
    [["ant", -1], ["prox", 1]].forEach(function (p) {
      var b = $(p[0]), z = vizinho(info, p[1]);
      b.hidden = !z; if (!z) return;
      b.querySelector("span").textContent = z.nome + " " + z.c;
      b.onclick = function () { ir(z.cod, z.c, null); window.scrollTo({ top: 0 }); };
    });
  }
  function creditos() {
    var box = $("creditos"); box.textContent = "";
    var h = document.createElement("h2"); h.textContent = UI === "en" ? "Sources" : (UI === "es" ? "Fuentes" : "De onde vem o texto"); box.appendChild(h);
    LINGUAS.forEach(function (l) {
      if (!indices[l]) return;
      var p = document.createElement("p"); var b = document.createElement("b"); b.textContent = indices[l].nome + " (" + indices[l].versao + ") · " + indices[l].licenca + ". ";
      p.appendChild(b); p.appendChild(document.createTextNode(indices[l].credito)); box.appendChild(p);
    });
  }

  // ---------- endereço ----------
  function hash() {
    var h = (location.hash || "").replace(/^#/, "").split("/");
    var ls = (h[0] || UI).split("+"), l = LINGUAS.indexOf(ls[0]) >= 0 ? ls[0] : UI, l2 = LINGUAS.indexOf(ls[1]) >= 0 && ls[1] !== l ? ls[1] : null;
    return { l: l, l2: l2, livro: h[1] ? decodeURIComponent(h[1]) : "gen", c: +h[2] || 1, v: +h[3] || null };
  }
  function escreverHash() {
    var h = "#" + estado.l + (estado.l2 ? "+" + estado.l2 : "") + "/" + estado.cod.toLowerCase() + "/" + estado.c + (estado.v ? "/" + estado.v : "");
    if (location.hash !== h) history.replaceState(null, "", h);
  }
  function ir(cod, c, v) { estado.cod = cod; estado.c = c; estado.v = v; escreverHash(); return desenhar(); }
  function deHash() {
    var h = hash(); estado.l = h.l; estado.l2 = h.l2;
    return Promise.all([indice(h.l)].concat(h.l2 ? [indice(h.l2)] : [])).then(function () {
      var cod = acharLivro(h.livro, h.l) || "GEN";
      return ir(cod, h.c, h.v);
    });
  }

  // ---------- tamanho da letra ----------
  var TAM = "cronicas-biblia-letra";
  function letra(delta) {
    var atual = parseFloat(localStorage.getItem(TAM) || "1.15");
    if (delta) atual = Math.min(1.6, Math.max(0.95, Math.round((atual + delta) * 100) / 100));
    try { localStorage.setItem(TAM, atual); } catch (e) {}
    document.documentElement.style.setProperty("--letra-biblia", atual + "rem");
  }

  document.addEventListener("DOMContentLoaded", function () {
    letra(0);
    $("lingua").addEventListener("change", function (e) {
      estado.l = e.target.value; if (estado.l2 === estado.l) estado.l2 = LINGUAS.filter(function (x) { return x !== estado.l; })[0];
      Promise.all([indice(estado.l)]).then(function () { ir(estado.cod, estado.c, null); });
    });
    $("livro").addEventListener("change", function (e) { ir(e.target.value, 1, null); });
    $("cap").addEventListener("change", function (e) { ir(estado.cod, +e.target.value, null); });
    $("ladoalado").addEventListener("click", function () {
      estado.l2 = estado.l2 ? null : LINGUAS.filter(function (x) { return x !== estado.l; })[0];
      (estado.l2 ? indice(estado.l2) : Promise.resolve()).then(function () { ir(estado.cod, estado.c, null); });
    });
    $("lingua2").addEventListener("change", function (e) {
      estado.l2 = e.target.value === estado.l ? null : e.target.value;
      indice(e.target.value).then(function () { ir(estado.cod, estado.c, null); });
    });
    $("menor").addEventListener("click", function () { letra(-0.05); });
    $("maior").addEventListener("click", function () { letra(0.05); });
    $("busca").addEventListener("submit", function (e) {
      e.preventDefault();
      Promise.all(LINGUAS.map(indice)).then(function () {
        var r = lerReferencia($("ref").value);
        var box = $("ref");
        if (!r) { box.setCustomValidity(TXT[UI].nao); box.reportValidity(); return; }
        box.setCustomValidity(""); ir(r.cod, r.c, r.v);
      });
    });
    $("ref").addEventListener("input", function () { this.setCustomValidity(""); });
    window.addEventListener("hashchange", function () { var h = hash(); if (("#" + estado.l + (estado.l2 ? "+" + estado.l2 : "") + "/" + estado.cod.toLowerCase() + "/" + estado.c + (estado.v ? "/" + estado.v : "")) !== location.hash) deHash(); });
    Promise.all(LINGUAS.map(indice)).catch(function () {}).then(deHash);
  });
})();
