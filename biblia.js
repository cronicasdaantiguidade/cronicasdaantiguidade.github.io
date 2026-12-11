/* Leitor da Bíblia · Crônicas da Antiguidade Sagrada · v1.2 (10/12/2026: número do versículo preso à 1ª palavra; marcas.js só no app) · v1.1 (08/12/2026: rótulos no idioma da página; Bíblia padrão = idioma da página)
   Dados: biblia/<pt|en|es>/indice.json e biblia/<lingua>/<COD>/<cap>.json (um arquivo por capítulo, 08/12/2026), carregados sob demanda.
   O livro inteiro segue em biblia/<lingua>/<COD>.json (fonte dos capítulos; o leitor não baixa).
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

  var EXTRA = {
    pt: { sel1: "1 versículo selecionado", seln: "{n} versículos selecionados", whats: "WhatsApp", email: "E-mail", copiar: "Copiar", copiado: "Copiado", compart: "Compartilhar", arte: "Criar arte", limpar: "Limpar", acoes: "Ações com os versículos selecionados", nota: "Ortografia atualizada pelo Crônicas da Antiguidade Sagrada (acentuação e erros de digitação). Nenhuma palavra foi trocada, tirada ou acrescentada.", lista: "Lista de alterações" },
    en: { sel1: "1 verse selected", seln: "{n} verses selected", whats: "WhatsApp", email: "Email", copiar: "Copy", copiado: "Copied", compart: "Share", arte: "Create art", limpar: "Clear", acoes: "Actions for the selected verses", nota: "Spelling updated by Crônicas da Antiguidade Sagrada (accents and typing errors). No word was changed, removed or added.", lista: "List of changes" },
    es: { sel1: "1 versículo seleccionado", seln: "{n} versículos seleccionados", whats: "WhatsApp", email: "Correo", copiar: "Copiar", copiado: "Copiado", compart: "Compartir", arte: "Crear arte", limpar: "Limpiar", acoes: "Acciones con los versículos seleccionados", nota: "Ortografía actualizada por Crônicas da Antiguidade Sagrada (acentuación y errores de tipeo). Ninguna palabra fue cambiada, quitada ni añadida.", lista: "Lista de cambios" }
  };
  Object.keys(EXTRA).forEach(function (l) { for (var k in EXTRA[l]) TXT[l][k] = EXTRA[l][k]; });
  // NOTA DE ORTOGRAFIA (ligada em 08/12/2026, revisão v1): aparece junto do crédito de cada versão que teve alteração
  // (BLIVRE e RV1909; a KJV não teve) e leva à lista na página biblia-alteracoes.html do mesmo idioma.
  var NOTA_ORTOGRAFIA = { ligada: true, lista: "biblia-alteracoes.html", sem_alteracao: ["KJV"] };
  var sel = {};   // versículos selecionados pelo clique: { 16: true, 17: true }
  var CAPITULAR = /^(JEHOVÁ|DIOS|SEÑOR|JESÚS|CRISTO|YO|EL|LA)$/; // não mexer nestas palavras
  var indices = {}, livros = {}, estado = { l: UI, l2: null, cod: "GEN", c: 1, v: null };
  var $ = function (id) { return document.getElementById(id); };

  // BÍBLIA FALADA (08/12/2026): estrutura pronta e OCULTA até o primeiro capítulo completo na voz do Cronista.
  // Para ligar: true aqui e o capítulo no audio/indice.json. Desligada, o audio.js nem é baixado (performance).
  // Teste local só em 127.0.0.1 com ?audio=teste.
  var AUDIO_LIGADO = true || (location.hostname === "127.0.0.1" && /[?&]audio=teste/.test(location.search));
  function audio(o) {
    if (window.CronicasAudio) return window.CronicasAudio.preparar(o);
    var s = document.createElement("script"); s.src = BASE + "audio.js"; s.onload = function () { window.CronicasAudio.preparar(o); }; document.head.appendChild(s);
  }
  window.CronicasBiblia = { selecionados: function () { return numeros(); },
    // 10/12/2026 (F1.6) para o marcas.js: onde está, limpar a seleção, nome do livro e o texto do versículo
    estado: function () { return { l: estado.l, l2: estado.l2, cod: estado.cod, c: estado.c }; },
    limpar: function () { numeros().forEach(alternar); },
    nomeLivro: function (l, cod) { var i = indices[l] && infoLivro(l, cod); return i ? i.b.nome : cod; },
    textoDe: function (n) { var d = livros[estado.l + "/" + estado.cod + "/" + estado.c], cap = d && capDe(d, estado.c), t = "";
      if (cap) cap.v.forEach(function (par) { if (par[0] === n) t = textoVerso(estado.l, n, par[1]); }); return t; } };
  function pegar(url) {
    return fetch(url, { cache: "default" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function indice(l) { return indices[l] ? Promise.resolve(indices[l]) : pegar(BASE + "biblia/" + l + "/indice.json").then(function (d) { indices[l] = d; return d; }); }
  function livro(l, cod, c) {     // um capítulo; devolve no formato do livro ({capitulos:[...]}) para o resto do leitor
    var k = l + "/" + cod + "/" + c;
    return livros[k] ? Promise.resolve(livros[k]) : pegar(BASE + "biblia/" + k + ".json").then(function (d) { livros[k] = { cod: d.cod, capitulos: [{ c: d.c, v: d.v }] }; return livros[k]; });
  }
  function capValido(l, cod, c) { var inf = infoLivro(l, cod); c = parseInt(c, 10) || 1; return inf ? Math.min(Math.max(1, c), inf.b.caps) : c; }
  function semAcento(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function versos(spec) {          // "16-18,20" → [16,17,18,20]
    var r = [];
    String(spec || "").split(",").forEach(function (p) {
      var m = p.split("-"), a = +m[0], b = +(m[1] || m[0]);
      if (a > 0 && b >= a && b - a < 200) for (var i = a; i <= b; i++) r.push(i);
    });
    return r;
  }
  function faixas(nums) {          // [16,17,18,20] → "16-18, 20"
    nums = nums.slice().sort(function (a, b) { return a - b; });
    var out = [], i = 0;
    while (i < nums.length) { var j = i; while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++; out.push(i === j ? "" + nums[i] : nums[i] + "-" + nums[j]); i = j + 1; }
    return out.join(", ");
  }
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
    // 10/12/2026 (F1.7): espaço que não quebra entre o número e a 1ª palavra: o número nunca fica sozinho no fim da linha
    s.appendChild(n); s.appendChild(document.createTextNode("\u00a0" + textoVerso(l, par[0], par[1]) + " "));
    return s;
  }
  function desenhar() {
    var l = estado.l, l2 = estado.l2, cod = estado.cod, c = estado.c, alvo = $("texto");
    var pedidos = [indice(l).then(function () { c = capValido(l, cod, c); return livro(l, cod, c); })];
    if (l2) pedidos.push(pedidos[0].then(function () { return Promise.all([indice(l2), livro(l2, cod, c)]); }));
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
      var marc = versos(estado.v);
      marc.forEach(function (n, i) {
        var e = document.getElementById("v" + n);
        if (e) { e.classList.add("marcado"); if (i === 0) e.scrollIntoView({ block: "center" }); }
      });
      var sv = $("vers"); sv.textContent = "";
      var o0 = document.createElement("option"); o0.value = ""; o0.textContent = "—"; sv.appendChild(o0);
      cap.v.forEach(function (par) { var o = document.createElement("option"); o.value = par[0]; o.textContent = par[0]; sv.appendChild(o); });
      sv.value = marc.length === 1 ? String(marc[0]) : "";
      sel = {}; barra();
      if (AUDIO_LIGADO) audio({ l: l, cod: cod, c: cap.c, n: cap.v[cap.v.length - 1][0], ui: UI });
      // 10/12/2026 (F1.6): aviso para o marcas.js (só no app) pintar as marcações e guardar onde a pessoa parou
      try { document.dispatchEvent(new CustomEvent("cronicas:capitulo", { detail: { l: l, l2: l2, cod: cod, c: cap.c } })); } catch (e) {}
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
      var b = $(p[0]), b2 = $(p[0] + "2"), z = vizinho(info, p[1]);
      b.hidden = !z; b2.disabled = !z; if (!z) return;
      b.querySelector("span").textContent = z.nome + " " + z.c;
      b2.title = b2.getAttribute("aria-label") + ": " + z.nome + " " + z.c;
      b.onclick = b2.onclick = function () { ir(z.cod, z.c, null); window.scrollTo({ top: 0 }); };
    });
    // 09/12/2026: o capítulo anterior e o próximo já vêm baixados quando a página fica livre (~1,3 KB cada),
    // para a troca de capítulo não esperar a rede
    var ja = function () { [-1, 1].forEach(function (d) { var z = vizinho(info, d); if (z) livro(estado.l, z.cod, z.c).catch(function () {}); }); };
    if (window.requestIdleCallback) requestIdleCallback(ja, { timeout: 2000 }); else setTimeout(ja, 800);
  }
  function creditos() {
    var box = $("creditos"); box.textContent = "";
    var h = document.createElement("h2"); h.textContent = UI === "en" ? "Sources" : (UI === "es" ? "Fuentes" : "De onde vem o texto"); box.appendChild(h);
    LINGUAS.forEach(function (l) {
      if (!indices[l]) return;
      var p = document.createElement("p"); var b = document.createElement("b"); b.textContent = indices[l].nome + " (" + indices[l].versao + ") · " + indices[l].licenca + ". ";
      p.appendChild(b); p.appendChild(document.createTextNode(indices[l].credito));
      if (NOTA_ORTOGRAFIA.ligada && indices[l].ortografia && NOTA_ORTOGRAFIA.sem_alteracao.indexOf(indices[l].versao) < 0) {
        var n = document.createElement("span"); n.className = "nota-ortografia"; n.textContent = " " + TXT[UI].nota + " ";
        var a = document.createElement("a"); a.href = NOTA_ORTOGRAFIA.lista + "#" + indices[l].versao; a.textContent = TXT[UI].lista;
        n.appendChild(a); n.appendChild(document.createTextNode(".")); p.appendChild(n);
      }
      box.appendChild(p);
    });
  }

  // ---------- endereço ----------
  function hash() {
    var h = (location.hash || "").replace(/^#/, "").split("/");
    var ls = (h[0] || UI).split("+"), l = LINGUAS.indexOf(ls[0]) >= 0 ? ls[0] : UI, l2 = LINGUAS.indexOf(ls[1]) >= 0 && ls[1] !== l ? ls[1] : null;
    return { l: l, l2: l2, livro: h[1] ? decodeURIComponent(h[1]) : "gen", c: +h[2] || 1, v: h[3] ? faixas(versos(decodeURIComponent(h[3]))).replace(/ /g, "") || null : null };
  }
  function escreverHash() {
    var h = "#" + estado.l + (estado.l2 ? "+" + estado.l2 : "") + "/" + estado.cod.toLowerCase() + "/" + estado.c + (estado.v ? "/" + estado.v : "");
    if (location.hash !== h) history.replaceState(null, "", h);
    // 09/12/2026 (ADA, revisão noturna): o PT · EN · ES do topo leva a mesma passagem, no idioma escolhido
    var resto = "/" + estado.cod.toLowerCase() + "/" + estado.c + (estado.v ? "/" + estado.v : "");
    [].forEach.call(document.querySelectorAll(".idioma a[hreflang]"), function (a) {
      var x = a.getAttribute("hreflang").slice(0, 2);
      if (LINGUAS.indexOf(x) >= 0) a.setAttribute("href", a.getAttribute("href").split("#")[0] + "#" + x + resto);
    });
  }
  function ir(cod, c, v) { estado.cod = cod; estado.c = c; estado.v = v; escreverHash(); return desenhar(); }
  function deHash() {
    var h = hash(); estado.l = h.l; estado.l2 = h.l2;
    return Promise.all([indice(h.l)].concat(h.l2 ? [indice(h.l2)] : [])).then(function () {
      var cod = acharLivro(h.livro, h.l) || "GEN";
      return ir(cod, h.c, h.v);
    });
  }

  // ---------- seleção de versículos e compartilhar ----------
  function numeros() { return Object.keys(sel).map(Number).sort(function (a, b) { return a - b; }); }
  function alternar(n) {
    if (sel[n]) delete sel[n]; else sel[n] = true;
    ["v" + n, "v2-" + n].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.toggle("sel", !!sel[n]); });
    barra();
  }
  function trecho() {
    var nums = numeros(), d = livros[estado.l + "/" + estado.cod + "/" + estado.c], cap = capDe(d, estado.c), mapa = {};
    cap.v.forEach(function (par) { mapa[par[0]] = par[1]; });
    var corpo = nums.map(function (n) { return (nums.length > 1 ? n + " " : "") + textoVerso(estado.l, n, mapa[n] || ""); }).join(" ");
    var ref = infoLivro(estado.l, estado.cod).b.nome + " " + estado.c + (estado.l === "en" ? ":" : ".") + faixas(nums);
    var url = location.origin + location.pathname + "#" + estado.l + "/" + estado.cod.toLowerCase() + "/" + estado.c + "/" + faixas(nums).replace(/ /g, "");
    var corpoArte = nums.length > 1 ? nums.map(function (n) { return textoVerso(estado.l, n, mapa[n] || ""); }).join(" ") : corpo;
    return { ref: ref, texto: "“" + corpo + "” — " + ref + " (" + indices[estado.l].nome + ")", url: url,
      corpo: "“" + corpoArte + "”", cod: estado.cod, c: estado.c, nums: nums, ui: UI, l: estado.l, versao: indices[estado.l].nome + " (" + indices[estado.l].versao + ")",
      trechoEm: trechoEm(estado.cod, estado.c, nums) };
  }
  // os mesmos versículos em outra Bíblia (a arte troca o idioma do texto sem trocar as imagens)
  function trechoEm(cod, c, nums) {
    return function (l) {
      return indice(l).then(function () { return livro(l, cod, c); }).then(function (d) {
        var cap = capDe(d, c), mapa = {}; cap.v.forEach(function (par) { mapa[par[0]] = par[1]; });
        return { l: l, corpo: "“" + nums.map(function (n) { return textoVerso(l, n, mapa[n] || ""); }).join(" ") + "”",
          ref: infoLivro(l, cod).b.nome + " " + c + (l === "en" ? ":" : ".") + faixas(nums),
          versao: indices[l].nome + " (" + indices[l].versao + ")" };
      });
    };
  }
  function barra() {
    var b = $("acoes-versos"); if (!b) return;
    var n = numeros().length, t = TXT[UI];
    b.hidden = !n;
    if (n) b.querySelector(".conta").textContent = n === 1 ? t.sel1 : t.seln.replace("{n}", n);
  }
  function montarBarra() {
    var t = TXT[UI], b = document.createElement("div");
    b.id = "acoes-versos"; b.className = "acoes-versos"; b.hidden = true; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", t.acoes);
    var c = document.createElement("span"); c.className = "conta"; c.setAttribute("aria-live", "polite"); b.appendChild(c);
    var botoes = [
      ["whats", function (x) { window.open("https://wa.me/?text=" + encodeURIComponent(x.texto + "\n" + x.url), "_blank", "noopener"); }],
      ["email", function (x) { location.href = "mailto:?subject=" + encodeURIComponent(x.ref) + "&body=" + encodeURIComponent(x.texto + "\n\n" + x.url); }],
      ["copiar", function (x, el) {
        var txt = x.texto + "\n" + x.url, ok = function () { el.textContent = t.copiado; setTimeout(function () { el.textContent = t.copiar; }, 1600); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () {}); }]
    ];
    if (navigator.share) botoes.push(["compart", function (x) { navigator.share({ title: x.ref, text: x.texto, url: x.url }).catch(function () {}); }]);
    botoes.push(["arte", function (x) {                // arte.js só baixa no primeiro clique (performance)
      if (!x) return;
      if (window.CronicasArte) return window.CronicasArte.abrir(x);
      var s = document.createElement("script"); s.src = BASE + "arte.js"; s.onload = function () { window.CronicasArte.abrir(x); }; document.head.appendChild(s);
    }]);
    botoes.push(["limpar", function () { numeros().forEach(alternar); }]);
    botoes.forEach(function (p) {
      var e = document.createElement("button"); e.type = "button"; e.textContent = t[p[0]]; e.className = "acao-" + p[0];
      e.addEventListener("click", function () { p[1](numeros().length ? trecho() : null, e); });
      b.appendChild(e);
    });
    document.body.appendChild(b);
  }

  // ---------- tamanho da letra ----------
  // v1.3: a letra cresce com a tela (o texto ocupa o cartão sem a linha ficar mais longa);
  // só grava quando o leitor aperta A- ou A+ (chave nova, a antiga gravava sempre 1.15)
  var TAM = "cronicas-biblia-letra2";
  function letraPadrao() {
    var w = window.innerWidth || 1280;
    return w >= 1600 ? 1.35 : w >= 1280 ? 1.25 : 1.15;
  }
  function letra(delta) {
    var salvo = null;
    try { salvo = localStorage.getItem(TAM); } catch (e) {}
    var atual = parseFloat(salvo || letraPadrao());
    if (delta) {
      atual = Math.min(1.7, Math.max(0.95, Math.round((atual + delta) * 100) / 100));
      try { localStorage.setItem(TAM, atual); } catch (e) {}
    }
    document.documentElement.style.setProperty("--letra-biblia", atual + "rem");
  }

  document.addEventListener("DOMContentLoaded", function () {
    letra(0); montarBarra();
    if (RAIZ.classList.contains("app")) { var mj = document.createElement("script"); mj.src = BASE + "marcas.js"; mj.async = true; document.head.appendChild(mj); }
    $("texto").addEventListener("click", function (ev) {
      if (window.getSelection && String(window.getSelection()).length > 1) return; // quem arrasta para copiar não marca
      var v = ev.target.closest(".verso"); if (!v) return;
      alternar(+v.querySelector("sup").textContent);
    });
    $("vers").addEventListener("change", function (e) { ir(estado.cod, estado.c, e.target.value || null); });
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
