/* Lista de alterações de ortografia das Bíblias · Crônicas da Antiguidade Sagrada · v1.5 (21/12/2026: regras T1 a T7, as mudanças de palavra decididas uma a uma; aviso na frase completada) · v1.4 (21/12/2026: a ortografia aprovada volta, por tipo) · v1.3 (21/12/2026) · v1.2 (16/12/2026, DM-09: explicação embaixo da alteração que pede uma, como Gn 14.20) · v1.1 (16/12/2026, DM-09: regras P6 e P7, dados com versão) · v1.0 (08/12/2026)
   Dados: biblia/alteracoes/<SIGLA>.json = {versao, total, versiculos, regras:{P1:{n,descricao}}, lista:[[cod,cap,vers,antes,depois,regra,{pt,en,es}?]]}
   Endereço: biblia-alteracoes.html#RV1909 abre já na versão. */
(function () {
  "use strict";
  var RAIZ = document.documentElement, BASE = RAIZ.getAttribute("data-base") || "";
  var UI = ["pt", "en", "es"].indexOf(RAIZ.getAttribute("data-lingua")) >= 0 ? RAIZ.getAttribute("data-lingua") : "pt";
  var VERSOES = { BLIVRE: "pt", KJV: "en", RV1909: "es" };
  var PADRAO = { pt: "BLIVRE", en: "BLIVRE", es: "RV1909" };
  var LOTE = 300;
  var T = {
    pt: { todos: "Todos os livros", todas: "Todas as regras", n: "{n} de {t} alterações", nada: "Nenhuma alteração com esse filtro.", sem: "Sem alterações: o texto é o da edição original.", mais: "Mostrar mais", erro: "Não consegui abrir a lista agora. Confira a conexão e tente de novo.", vers: "{v} versículos alterados, {t} alterações" },
    en: { todos: "All books", todas: "All rules", n: "{n} of {t} changes", nada: "No change matches this filter.", sem: "No changes: the text is that of the original edition.", mais: "Show more", erro: "Could not open the list right now. Check the connection and try again.", vers: "{v} verses changed, {t} changes" },
    es: { todos: "Todos los libros", todas: "Todas las reglas", n: "{n} de {t} cambios", nada: "Ningún cambio con ese filtro.", sem: "Sin cambios: el texto es el de la edición original.", mais: "Mostrar más", erro: "No pude abrir la lista ahora. Revise la conexión e intente de nuevo.", vers: "{v} versículos cambiados, {t} cambios" }
  };
  var REGRAS = {
    en: { E1: "space between words and marks adjusted", C1: "decorative capitals at the start of the chapter set in normal case", O1: "typing error, accent or split word", O2: "punctuation corrected", O3: "today's spelling: the same word, written as it is today", T1: "wrong word in the edition, corrected from the biblical original", T2: "missing word, supplied from the biblical original", T3: "repeated or extra word, removed", T4: "agreement: number, gender or person of the verb", T5: "number written out with \"e\" (and)", T6: "missing phrase, completed in brackets from the Hebrew or the Greek", T7: "punctuation, joined or split word" },
    es: { E1: "espacio entre palabras y signos ajustado", C1: "mayúsculas decorativas del comienzo del capítulo en letra normal", O1: "error tipográfico, acento o palabra partida", O2: "puntuación corregida", O3: "grafía de hoy: la misma palabra, escrita como hoy", T1: "palabra errada en la edición, corregida por el original bíblico", T2: "palabra que faltaba, puesta por el original bíblico", T3: "palabra repetida o de más, retirada", T4: "concordancia: número, género o persona del verbo", T5: "número escrito con la \"e\" (y)", T6: "frase que faltaba, completada entre corchetes a partir del hebreo o del griego", T7: "puntuación, palabra unida o separada" }
  };
  var $ = function (id) { return document.getElementById(id); };
  var dados = {}, nomes = {}, atual = null, visiveis = [], mostrados = 0;

  var vDados = window.cronicasDados || function () { return ""; };
  function pegar(url) { return fetch(url, { cache: "default" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function semAcento(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function regraTexto(k, d) { return (REGRAS[UI] && REGRAS[UI][k]) || (d.regras[k] && d.regras[k].descricao) || k; }

  function abrir(sigla) {
    atual = sigla; $("versao").value = sigla;
    if (location.hash !== "#" + sigla) history.replaceState(null, "", "#" + sigla);
    var p = dados[sigla] ? Promise.resolve(dados[sigla]) : pegar(BASE + "biblia/alteracoes/" + sigla + ".json" + vDados(sigla)).then(function (d) { dados[sigla] = d; return d; });
    return p.then(function (d) {
      var regra = $("regra"), livro = $("livro");
      regra.textContent = ""; livro.textContent = "";
      var o = document.createElement("option"); o.value = ""; o.textContent = T[UI].todas; regra.appendChild(o);
      Object.keys(d.regras).sort().forEach(function (k) { var x = document.createElement("option"); x.value = k; x.textContent = k + " · " + regraTexto(k, d) + " (" + d.regras[k].n + ")"; regra.appendChild(x); });
      o = document.createElement("option"); o.value = ""; o.textContent = T[UI].todos; livro.appendChild(o);
      var tem = {}; d.lista.forEach(function (x) { tem[x[0]] = (tem[x[0]] || 0) + 1; });
      (nomes.livros || []).forEach(function (b) { if (!tem[b.cod]) return; var x = document.createElement("option"); x.value = b.cod; x.textContent = b.nome + " (" + tem[b.cod] + ")"; livro.appendChild(x); });
      $("resumo").textContent = d.total ? T[UI].vers.replace("{v}", d.versiculos.toLocaleString(UI)).replace("{t}", d.total.toLocaleString(UI)) : "";
      filtrar();
    }).catch(function () { $("corpo").textContent = ""; $("conta").textContent = T[UI].erro; });
  }
  function filtrar() {
    var d = dados[atual]; if (!d) return;
    var livro = $("livro").value, regra = $("regra").value, q = semAcento($("busca").value.trim());
    visiveis = d.lista.filter(function (x) {
      return (!livro || x[0] === livro) && (!regra || x[5] === regra) && (!q || semAcento(x[3]).indexOf(q) >= 0 || semAcento(x[4]).indexOf(q) >= 0 || refBate(semAcento(refDe(x)), q));
    });
    $("corpo").textContent = ""; mostrados = 0; mais();
  }
  function refBate(r, q) { return r.indexOf(q) === 0 && !(/\d$/.test(q) && /\d/.test(r.charAt(q.length))); }
  function refDe(x) { return nomeLivro(x[0]) + " " + x[1] + (UI === "en" ? ":" : ".") + x[2]; }
  function nomeLivro(cod) { var b = (nomes.livros || []).filter(function (x) { return x.cod === cod; })[0]; return b ? b.nome : cod; }
  function mais() {
    var d = dados[atual], corpo = $("corpo"), fim = Math.min(visiveis.length, mostrados + LOTE), l = VERSOES[atual];
    for (var i = mostrados; i < fim; i++) {
      var x = visiveis[i], tr = document.createElement("tr");
      var a = document.createElement("a"); a.href = "biblia.html#" + l + "/" + x[0].toLowerCase() + "/" + x[1] + "/" + x[2];
      a.textContent = refDe(x);
      var c1 = document.createElement("td"); c1.appendChild(a); tr.appendChild(c1);
      var c2 = document.createElement("td"); c2.className = "troca"; c2.setAttribute("lang", l === "en" ? "en" : l === "es" ? "es" : "pt-BR");
      var s1 = document.createElement("del"); s1.textContent = x[3]; var s2 = document.createElement("ins"); s2.textContent = x[4];
      c2.appendChild(s1); c2.appendChild(document.createTextNode(" → ")); c2.appendChild(s2); tr.appendChild(c2);
      if (x[6]) { var nt = document.createElement("p"); nt.className = "nota-alt"; nt.setAttribute("lang", RAIZ.lang || UI); nt.textContent = x[6][UI] || x[6].pt; c2.appendChild(nt); }
      var c3 = document.createElement("td"); c3.className = "regra"; c3.textContent = x[5]; c3.title = regraTexto(x[5], d); tr.appendChild(c3);
      corpo.appendChild(tr);
    }
    mostrados = fim;
    $("conta").textContent = !d.total ? T[UI].sem : visiveis.length ? T[UI].n.replace("{n}", visiveis.length.toLocaleString(UI)).replace("{t}", d.total.toLocaleString(UI)) : T[UI].nada;
    $("mais").hidden = mostrados >= visiveis.length;
    $("tabela").hidden = !visiveis.length;
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("mais").textContent = T[UI].mais;
    $("versao").addEventListener("change", function (e) { abrir(e.target.value); });
    $("livro").addEventListener("change", filtrar);
    $("regra").addEventListener("change", filtrar);
    $("busca").addEventListener("input", filtrar);
    $("mais").addEventListener("click", mais);
    window.addEventListener("hashchange", function () { var h = location.hash.slice(1); if (VERSOES[h] && h !== atual) abrir(h); });
    pegar(BASE + "biblia/" + UI + "/indice.json" + vDados(UI)).then(function (d) { nomes = d; }).catch(function () {}).then(function () {
      var h = location.hash.slice(1); abrir(VERSOES[h] ? h : PADRAO[UI]);
    });
  });
})();
