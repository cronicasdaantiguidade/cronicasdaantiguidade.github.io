/* Leitor da Bíblia · Crônicas da Antiguidade Sagrada · v1.3 (11/12/2026: barra dos versículos em uma linha, F1.10 B) · v1.2 (10/12/2026: número do versículo preso à 1ª palavra; marcas.js só no app) · v1.1 (08/12/2026: rótulos no idioma da página; Bíblia padrão = idioma da página)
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
    pt: { sel1: "1 versículo selecionado", seln: "{n} versículos selecionados", whats: "WhatsApp", email: "E-mail", copiar: "Copiar", copiado: "Copiado", compart: "Compartilhar", arte: "Criar arte", arte_curto: "Arte", limpar: "Limpar seleção", acoes: "Ações com os versículos selecionados", nota: "O texto em português e em espanhol foi modificado: atualizamos a ortografia e corrigimos erros da edição. No português, o que está entre colchetes é frase do hebraico ou do grego que faltava na edição, completada por nós. Em inglês, só a grafia de algumas palavras foi atualizada. Cada mudança está na {lista}.", lista: "lista de alterações" },
    en: { sel1: "1 verse selected", seln: "{n} verses selected", whats: "WhatsApp", email: "Email", copiar: "Copy", copiado: "Copied", compart: "Share", arte: "Create art", arte_curto: "Art", limpar: "Clear selection", acoes: "Actions for the selected verses", nota: "The Portuguese and Spanish texts were modified: we updated the spelling and corrected errors in the edition. In Portuguese, text in square brackets is a phrase from the Hebrew or the Greek that was missing in the edition, completed by us. In English, only the spelling of some words was updated. Every change is in the {lista}.", lista: "list of changes" },
    es: { sel1: "1 versículo seleccionado", seln: "{n} versículos seleccionados", whats: "WhatsApp", email: "Correo", copiar: "Copiar", copiado: "Copiado", compart: "Compartir", arte: "Crear arte", arte_curto: "Arte", limpar: "Limpiar selección", acoes: "Acciones con los versículos seleccionados", nota: "El texto en portugués y en español fue modificado: actualizamos la ortografía y corregimos errores de la edición. En portugués, lo que está entre corchetes es una frase del hebreo o del griego que faltaba en la edición, completada por nosotros. En inglés, solo se actualizó la grafía de algunas palabras. Cada cambio está en la {lista}.", lista: "lista de cambios" }
  };
  Object.keys(EXTRA).forEach(function (l) { for (var k in EXTRA[l]) TXT[l][k] = EXTRA[l][k]; });
  // NOTA DO TEXTO (21/12/2026, "A Bíblia é imutável"): junto do crédito de cada versão que teve ajuste de espaço ou de maiúscula,
  // com a lista em biblia-alteracoes.html do mesmo idioma. A KJV não teve ajuste.
  var NOTA_ORTOGRAFIA = { ligada: true, lista: "biblia-alteracoes.html", sem_alteracao: ["KJV"] };
  var sel = {};   // versículos selecionados pelo clique: { 16: true, 17: true }
  var NOME_SITE = { pt: "Crônicas da Antiguidade Sagrada", en: "Chronicles of Sacred Antiquity", es: "Crónicas de la Antigüedad Sagrada" };  // RP-088: o nome na língua da página
  function arq(n) { return BASE + (window.cronicasArq ? window.cronicasArq(n) : n); }  // RP-089: com a versão do conteúdo
  var indices = {}, livros = {}, estado = { l: UI, l2: null, cod: "GEN", c: 1, v: null };
  var $ = function (id) { return document.getElementById(id); };

  // BÍBLIA FALADA (08/12/2026): estrutura pronta e OCULTA até o primeiro capítulo completo na voz do Cronista.
  // Para ligar: true aqui e o capítulo no audio/indice.json. Desligada, o audio.js nem é baixado (performance).
  // Teste local só em 127.0.0.1 com ?audio=teste.
  var AUDIO_LIGADO = true || (location.hostname === "127.0.0.1" && /[?&]audio=teste/.test(location.search));
  function audio(o) {
    if (window.CronicasAudio) return window.CronicasAudio.preparar(o);
    var s = document.createElement("script"); s.src = arq("audio.js"); s.onload = function () { window.CronicasAudio.preparar(o); }; document.head.appendChild(s);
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
  var vDados = window.cronicasDados || function () { return ""; };  // DM-09: ?v= do conteúdo, posto pelo construir_site.py
  function indice(l) { return indices[l] ? Promise.resolve(indices[l]) : pegar(BASE + "biblia/" + l + "/indice.json" + vDados(l)).then(function (d) { indices[l] = d; return d; }); }
  function livro(l, cod, c) {     // um capítulo; devolve no formato do livro ({capitulos:[...]}) para o resto do leitor
    var k = l + "/" + cod + "/" + c;
    return livros[k] ? Promise.resolve(livros[k]) : pegar(BASE + "biblia/" + k + ".json" + vDados(l)).then(function (d) { livros[k] = { cod: d.cod, capitulos: [{ c: d.c, t: d.t, v: d.v }] }; return livros[k]; });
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
  function textoVerso(l, n, t) { return t; }  // 21/12/2026: a Bíblia é imutável; a tela mostra o arquivo, letra por letra
  function capDe(d, c) { for (var i = 0; i < d.capitulos.length; i++) if (d.capitulos[i].c === c) return d.capitulos[i]; return null; }
  function versoEl(l, par) {
    var s = document.createElement("span"); s.className = "verso"; s.id = (l === estado.l ? "v" : "v2-") + par[0]; s.setAttribute("lang", l);
    var n = document.createElement("sup"); n.textContent = par[0];
    // 10/12/2026 (F1.7): espaço que não quebra entre o número e a 1ª palavra: o número nunca fica sozinho no fim da linha
    s.appendChild(n); s.appendChild(document.createTextNode("\u00a0" + textoVerso(l, par[0], par[1]) + " "));
    return s;
  }
  function tituloSalmo(l, t) {   // 21/12/2026: o título do salmo é do texto original (em espanhol ele já vem no versículo 1)
    var p = document.createElement("p"); p.className = "titulo-salmo"; p.setAttribute("lang", l); p.textContent = t || ""; return p;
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
      document.title = info.b.nome + " " + cap.c + " · " + NOME_BIBLIA[UI] + " · " + NOME_SITE[UI];
      alvo.textContent = "";
      alvo.className = "texto" + (l2 ? " duplo" : "");
      if (!l2) {
        if (cap.t) alvo.appendChild(tituloSalmo(l, cap.t));
        var p = document.createElement("p"); p.setAttribute("lang", l);
        cap.v.forEach(function (par) { p.appendChild(versoEl(l, par)); });
        alvo.appendChild(p);
      } else {
        var cap2 = capDe(r[1][1], cap.c), mapa = {};
        if (cap2) cap2.v.forEach(function (par) { mapa[par[0]] = par; });
        var h = document.createElement("div"); h.className = "linha cab-duplo";
        [l, l2].forEach(function (x) { var e = document.createElement("div"); e.className = "eyebrow"; e.textContent = ROTULO[x]; h.appendChild(e); });
        alvo.appendChild(h);
        if (cap.t || (cap2 && cap2.t)) {
          var lt = document.createElement("div"); lt.className = "linha";
          lt.appendChild(tituloSalmo(l, cap.t)); lt.appendChild(tituloSalmo(l2, cap2 && cap2.t)); alvo.appendChild(lt);
        }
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
      if (NOTA_ORTOGRAFIA.ligada && indices[l].ajustes && NOTA_ORTOGRAFIA.sem_alteracao.indexOf(indices[l].versao) < 0) {
        var n = document.createElement("span"); n.className = "nota-ortografia";
        var frase = TXT[UI].nota.split("{lista}");
        var a = document.createElement("a"); a.href = NOTA_ORTOGRAFIA.lista + "#" + indices[l].versao; a.textContent = TXT[UI].lista;
        n.appendChild(document.createTextNode(" " + frase[0])); n.appendChild(a); n.appendChild(document.createTextNode(frase[1])); p.appendChild(n);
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
  // v1.3 (11/12/2026, F1.10, Paulo escolheu "B · uma linha"): compartilhar, copiar, ouvir e marcar só com ícone (o nome
  // aparece no toque longo, no mouse e no teclado); Arte com ícone e nome; no celular com Compartilhar do aparelho,
  // WhatsApp e E-mail saem da barra (o Compartilhar já tem os dois). As cores só abrem em Marcar (marcas.js, no app).
  var ICO = {
    compart: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 19 11h-1"/>',
    copiar: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    ouvir: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    marcar: '<path d="m14.5 4.5 5 5L10 19H5v-5z"/><path d="M12.5 6.5l5 5"/><path d="M4 21.5h16"/>',
    arte: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.7"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18"/>',
    whats: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.3A8.5 8.5 0 1 1 20.5 11.5z"/>',
    email: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    limpar: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + "</svg>"; }
  // botão da barra: "ic" = só ícone (nome no aria-label e na dica); "rot" = ícone e nome
  function botaoAcao(k, nome, tipo, fn) {
    var e = document.createElement("button"); e.type = "button"; e.className = tipo + " acao-" + k;
    if (tipo.split(" ")[0] === "ic") { e.innerHTML = svg(k); e.setAttribute("aria-label", nome); e.setAttribute("data-dica", nome); }
    else e.innerHTML = svg(k) + "<span>" + nome + "</span>";
    if (fn) e.addEventListener("click", function () { fn(numeros().length ? trecho() : null, e); });
    return e;
  }
  var dicaEl = null, dicaT = null;
  function dica(b, texto) {
    if (!dicaEl) { dicaEl = document.createElement("div"); dicaEl.className = "dica-acao"; dicaEl.setAttribute("role", "tooltip"); dicaEl.hidden = true; document.body.appendChild(dicaEl); }
    var r = b.getBoundingClientRect();
    dicaEl.textContent = texto || b.getAttribute("data-dica"); dicaEl.hidden = false;
    dicaEl.style.left = Math.round(r.left + r.width / 2) + "px"; dicaEl.style.top = Math.round(r.top - 8) + "px";
    clearTimeout(dicaT); dicaT = setTimeout(function () { dicaEl.hidden = true; }, 1600);
  }
  function some() { if (dicaEl) dicaEl.hidden = true; }
  function montarBarra() {
    var t = TXT[UI], b = document.createElement("div");
    b.id = "acoes-versos"; b.className = "acoes-versos"; b.hidden = true; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", t.acoes);
    var topo = document.createElement("div"); topo.className = "bv-topo";
    var c = document.createElement("span"); c.className = "conta"; c.setAttribute("aria-live", "polite"); topo.appendChild(c);
    topo.appendChild(botaoAcao("limpar", t.limpar, "ic fechar", function () { numeros().forEach(alternar); some(); }));
    b.appendChild(topo);
    var linha = document.createElement("div"); linha.className = "bv-linha";
    if (navigator.share) linha.appendChild(botaoAcao("compart", t.compart, "ic", function (x) { if (x) navigator.share({ title: x.ref, text: x.texto, url: x.url }).catch(function () {}); }));
    linha.appendChild(botaoAcao("copiar", t.copiar, "ic", function (x, el) {
      if (!x || !navigator.clipboard) return;
      navigator.clipboard.writeText(x.texto + "\n" + x.url).then(function () {
        el.innerHTML = svg("ok"); el.classList.add("ok"); dica(el, t.copiado);
        setTimeout(function () { el.innerHTML = svg("copiar"); el.classList.remove("ok"); }, 1600);
      }, function () {});
    }));
    var sep = document.createElement("span"); sep.className = "sep"; sep.setAttribute("aria-hidden", "true"); linha.appendChild(sep);
    linha.appendChild(botaoAcao("arte", t.arte_curto, "rot", function (x) {     // arte.js só baixa no primeiro clique (performance)
      if (!x) return;
      if (window.CronicasArte) return window.CronicasArte.abrir(x);
      var s = document.createElement("script"); s.src = arq("arte.js"); s.onload = function () { window.CronicasArte.abrir(x); }; document.head.appendChild(s);
    }));
    linha.appendChild(botaoAcao("whats", t.whats, "rot", function (x) { if (x) window.open("https://wa.me/?text=" + encodeURIComponent(x.texto + "\n" + x.url), "_blank", "noopener"); }));
    linha.appendChild(botaoAcao("email", t.email, "rot", function (x) { if (x) location.href = "mailto:?subject=" + encodeURIComponent(x.ref) + "&body=" + encodeURIComponent(x.texto + "\n\n" + x.url); }));
    b.appendChild(linha);
    // no celular com o Compartilhar do aparelho, WhatsApp e E-mail saem (o Compartilhar já tem os dois)
    if (navigator.share && window.matchMedia && matchMedia("(pointer:coarse)").matches) b.classList.add("so-compart");
    // dica: mouse em cima, toque longo (450 ms) ou foco pelo teclado; vale também para Ouvir e Marcar (audio.js, marcas.js)
    var segura = null;
    b.addEventListener("pointerover", function (ev) { var x = ev.target.closest("[data-dica]"); if (x && ev.pointerType === "mouse") dica(x); });
    b.addEventListener("pointerout", function (ev) { if (ev.pointerType === "mouse") some(); });
    b.addEventListener("focusin", function (ev) { var x = ev.target.closest("[data-dica]"); if (x && document.documentElement.classList.contains("teclado")) dica(x); });
    b.addEventListener("touchstart", function (ev) { var x = ev.target.closest("[data-dica]"); clearTimeout(segura); if (x) segura = setTimeout(function () { dica(x); }, 450); }, { passive: true });
    b.addEventListener("touchend", function () { clearTimeout(segura); });
    b.addEventListener("contextmenu", function (ev) { if (ev.target.closest("[data-dica]")) ev.preventDefault(); });
    document.body.appendChild(b);
  }
  // para o audio.js e o marcas.js porem os botões deles com o mesmo desenho, antes do separador
  window.CronicasBarra = { botao: function (k, nome, fn) { var e = botaoAcao(k, nome, "ic"); if (fn) e.addEventListener("click", fn); return e; },
    antesDoSeparador: function (e) { var b = $("acoes-versos"); if (b) b.querySelector(".bv-linha").insertBefore(e, b.querySelector(".bv-linha .sep")); } };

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
    if (RAIZ.classList.contains("app")) { var mj = document.createElement("script"); mj.src = arq("marcas.js"); mj.async = true; document.head.appendChild(mj); }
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
