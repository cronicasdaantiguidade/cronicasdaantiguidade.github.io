/* marcas.js · v1.0 · 10/12/2026 · ADA (F1.6) · só no app instalado (o biblia.js baixa este arquivo só quando <html class="app">)
   O que faz, sem login e sem custo, tudo guardado só no aparelho (localStorage; some se o app for desinstalado):
   a) marcar versículos com 6 cores: seleciona 1 ou vários, toca a cor, a seleção some; "Tirar cor" desfaz;
   b) guarda o livro e o capítulo onde a pessoa parou (o biblia.html volta para lá ao abrir sem endereço);
   c) "Minhas marcações" no topo da Bíblia: lista cada marcação e leva até ela.
   A marcação é do versículo (livro/capítulo/número), vale nas 3 línguas. Não altera o texto bíblico: só pinta o fundo. */
(function () {
  "use strict";
  var B = window.CronicasBiblia; if (!B) return;
  var raiz = document.documentElement, L = raiz.getAttribute("data-lingua") || "pt";
  var CH = "cronicas-marcas-v1", ONDE = "cronicas-onde-parou";
  var CORES = {
    pt: ["Escarlate", "Ouro", "Oliva", "Céu", "Índigo", "Púrpura"],
    en: ["Scarlet", "Gold", "Olive", "Sky", "Indigo", "Purple"],
    es: ["Escarlata", "Oro", "Oliva", "Cielo", "Índigo", "Púrpura"]
  }[L];
  var T = {
    pt: { marcar_curto: "Marcar", marcar: "Marcar com", tirar: "Tirar cor", titulo: "Minhas marcações", vazio: "Você ainda não marcou nenhum versículo. Toque num versículo, escolha a cor e ele fica marcado neste aparelho.", fechar: "Fechar", remover: "Tirar esta marcação", nota: "Ficam só neste aparelho." },
    en: { marcar_curto: "Highlight", marcar: "Highlight with", tirar: "Remove color", titulo: "My highlights", vazio: "You have not highlighted any verse yet. Tap a verse, choose a color and it stays highlighted on this device.", fechar: "Close", remover: "Remove this highlight", nota: "Kept only on this device." },
    es: { marcar_curto: "Marcar", marcar: "Marcar con", tirar: "Quitar color", titulo: "Mis marcas", vazio: "Todavía no marcó ningún versículo. Toque un versículo, elija el color y queda marcado en este dispositivo.", fechar: "Cerrar", remover: "Quitar esta marca", nota: "Se guardan solo en este dispositivo." }
  }[L];
  function ler() { try { return JSON.parse(localStorage.getItem(CH) || "{}") || {}; } catch (e) { return {}; } }
  function gravar(m) { try { localStorage.setItem(CH, JSON.stringify(m)); } catch (e) {} }
  var marcas = ler();
  function chave(cod, c, n) { return cod + "/" + c + "/" + n; }

  function pintar() {
    var e = B.estado();
    [].forEach.call(document.querySelectorAll("#texto .verso"), function (v) {
      var n = +v.querySelector("sup").textContent, m = marcas[chave(e.cod, e.c, n)];
      if (m) v.setAttribute("data-cor", m.cor); else v.removeAttribute("data-cor");
    });
  }
  function aplicar(cor) {               // cor 1..6, ou 0 = tirar
    var e = B.estado(), nums = B.selecionados(); if (!nums.length) return;
    marcas = ler();
    nums.forEach(function (n) {
      var k = chave(e.cod, e.c, n);
      if (!cor) delete marcas[k];
      else marcas[k] = { cor: cor, l: e.l, t: Date.now(), x: (B.textoDe(n) || "").slice(0, 140) };
    });
    gravar(marcas); B.limpar(); pintar();      // marcou: a seleção some (pedido do Paulo, 10/12)
  }
  function onde(e) { try { localStorage.setItem(ONDE, e.l + (e.l2 ? "+" + e.l2 : "") + "/" + e.cod.toLowerCase() + "/" + e.c); } catch (x) {} }

  // ---------- cores na barra de ações dos versículos ----------
  var barra = document.getElementById("acoes-versos");
  if (barra) {
    var g = document.createElement("div"); g.className = "cores-marca"; g.setAttribute("role", "group"); g.setAttribute("aria-label", T.marcar);
    CORES.forEach(function (nome, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "cor"; b.setAttribute("data-cor", i + 1);
      b.setAttribute("aria-label", T.marcar + " " + nome); b.title = nome;
      b.addEventListener("click", function () { aplicar(i + 1); });
      g.appendChild(b);
    });
    var tira = document.createElement("button"); tira.type = "button"; tira.className = "tirar"; tira.textContent = T.tirar;
    tira.addEventListener("click", function () { aplicar(0); });
    g.appendChild(tira);
    if (window.CronicasBarra) {
      // 11/12/2026 (F1.10 B): as cores só abrem quando se toca em Marcar (ícone com o nome na dica)
      g.id = "cores-marca"; g.hidden = true;
      var mb = window.CronicasBarra.botao("marcar", T.marcar_curto);
      mb.setAttribute("aria-expanded", "false"); mb.setAttribute("aria-controls", "cores-marca");
      mb.addEventListener("click", function () { var a = mb.getAttribute("aria-expanded") !== "true"; mb.setAttribute("aria-expanded", a); g.hidden = !a; });
      window.CronicasBarra.antesDoSeparador(mb);
      barra.insertBefore(g, barra.querySelector(".bv-linha"));
      // a barra fecha (seleção vazia) → as cores fecham junto
      new MutationObserver(function () { if (barra.hidden) { mb.setAttribute("aria-expanded", "false"); g.hidden = true; } }).observe(barra, { attributes: true, attributeFilter: ["hidden"] });
    } else barra.insertBefore(g, barra.firstChild);
  }

  // ---------- Minhas marcações ----------
  var dlg = null;
  function abrirLista() {
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "lista-marcas"; dlg.setAttribute("aria-labelledby", "lm-tit");
      dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    marcas = ler(); dlg.textContent = "";
    var topo = document.createElement("div"); topo.className = "lm-topo";
    var h = document.createElement("h2"); h.id = "lm-tit"; h.textContent = T.titulo; topo.appendChild(h);
    var f = document.createElement("button"); f.type = "button"; f.className = "lm-fechar"; f.textContent = "×"; f.setAttribute("aria-label", T.fechar);
    f.addEventListener("click", function () { dlg.close(); }); topo.appendChild(f); dlg.appendChild(topo);
    var nota = document.createElement("p"); nota.className = "lm-nota"; nota.textContent = T.nota; dlg.appendChild(nota);
    var ks = Object.keys(marcas).sort(function (a, b) { return marcas[b].t - marcas[a].t; });
    if (!ks.length) { var v = document.createElement("p"); v.className = "lm-vazio"; v.textContent = T.vazio; dlg.appendChild(v); }
    else {
      var ul = document.createElement("ul");
      ks.forEach(function (k) {
        var m = marcas[k], p = k.split("/"), cod = p[0], c = p[1], n = p[2], l = B.estado().l;
        var li = document.createElement("li"); li.setAttribute("data-cor", m.cor);
        var a = document.createElement("a"); a.href = "#" + l + "/" + cod.toLowerCase() + "/" + c + "/" + n;
        var r = document.createElement("b"); r.textContent = B.nomeLivro(l, cod) + " " + c + (l === "en" ? ":" : ".") + n;
        var s = document.createElement("span"); s.className = "lm-cor"; s.textContent = CORES[m.cor - 1] || "";
        var x = document.createElement("span"); x.className = "lm-txt"; x.textContent = m.x || "";
        a.appendChild(r); a.appendChild(s); a.appendChild(x);
        a.addEventListener("click", function () { dlg.close(); });
        var del = document.createElement("button"); del.type = "button"; del.className = "lm-tirar"; del.textContent = "×"; del.setAttribute("aria-label", T.remover); del.title = T.remover;
        del.addEventListener("click", function () { marcas = ler(); delete marcas[k]; gravar(marcas); li.remove(); pintar(); if (!dlg.querySelector("li")) abrirLista(); });
        li.appendChild(a); li.appendChild(del); ul.appendChild(li);
      });
      dlg.appendChild(ul);
    }
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
  }
  var botao = document.getElementById("minhas-marcas");
  if (botao) botao.addEventListener("click", abrirLista);

  document.addEventListener("cronicas:capitulo", function (ev) { pintar(); onde(ev.detail); });
  if (document.querySelector("#texto .verso")) { pintar(); onde(B.estado()); }
})();
