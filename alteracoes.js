/* Lista de alterações de ortografia das Bíblias · Crônicas da Antiguidade Sagrada · v1.2 (16/12/2026, DM-09: explicação embaixo da alteração que pede uma, como Gn 14.20) · v1.1 (16/12/2026, DM-09: regras P6 e P7, dados com versão) · v1.0 (08/12/2026)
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
    pt: { todos: "Todos os livros", todas: "Todas as regras", n: "{n} de {t} alterações", nada: "Nenhuma alteração com esse filtro.", sem: "Sem alterações: a revisão não achou nenhum erro de ortografia nesta versão.", mais: "Mostrar mais", erro: "Não consegui abrir a lista agora. Confira a conexão e tente de novo.", vers: "{v} versículos alterados, {t} alterações" },
    en: { todos: "All books", todas: "All rules", n: "{n} of {t} changes", nada: "No change matches this filter.", sem: "No changes: the review found no spelling error in this version.", mais: "Show more", erro: "Could not open the list right now. Check the connection and try again.", vers: "{v} verses changed, {t} changes" },
    es: { todos: "Todos los libros", todas: "Todas las reglas", n: "{n} de {t} cambios", nada: "Ningún cambio con ese filtro.", sem: "Sin cambios: la revisión no encontró ningún error de ortografía en esta versión.", mais: "Mostrar más", erro: "No pude abrir la lista ahora. Revise la conexión e intente de nuevo.", vers: "{v} versículos cambiados, {t} cambios" }
  };
  var REGRAS = {
    en: { P1: "space before punctuation removed", P2: "missing space after punctuation added", P3: "loose hyphen joined (pronoun or compound word)", P4: "punctuation doubled by a typing error", P5: "obvious typing error in one word (letter swapped, missing or extra; words run together)", P6: "obvious proofreading error in punctuation, an accent, one letter or word spacing", P7: "obvious proofreading error in one word (repeated, extra, missing or wrong)", R1: "the preposition and conjunctions á, é, ó, ú become a, e, o, u (current RAE rule)", R2: "fué, fuí, dió, vió, ví, dí, tí, pié, piés become fue, fui, dio, vio, vi, di, ti, pie, pies", R3: "the first word of the chapter, printed in capitals, goes to normal case" },
    es: { P1: "se quitó el espacio antes de la puntuación", P2: "se añadió el espacio que faltaba después de la puntuación", P3: "guion suelto unido (pronombre o palabra compuesta)", P4: "puntuación duplicada por error de tipeo", P5: "error evidente de tipeo en una palabra (letra cambiada, que falta o sobra; palabras pegadas)", P6: "error evidente de revisión en la puntuación, el acento, una letra o la separación de las palabras", P7: "error evidente de revisión en una palabra (repetida, sobrante, omitida o cambiada por error)", R1: "la preposición y las conjunciones á, é, ó, ú pasan a a, e, o, u (norma actual de la RAE)", R2: "fué, fuí, dió, vió, ví, dí, tí, pié, piés pasan a fue, fui, dio, vio, vi, di, ti, pie, pies", R3: "la primera palabra del capítulo, impresa en mayúsculas, pasa a letra normal" }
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
