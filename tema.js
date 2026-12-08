/* Claro e escuro do site: segue o aparelho até a pessoa escolher; a escolha fica guardada neste navegador. */
(function () {
  var raiz = document.documentElement, chave = "cronicas-tema";
  function salvo() { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function atual() { return raiz.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
  var s = salvo(); if (s === "dark" || s === "light") raiz.setAttribute("data-theme", s);
  function pinta() {
    var b = document.querySelector(".tema"); if (!b) return;
    var escuro = atual() === "dark";
    b.querySelector(".sol").className = "sol" + (escuro ? "" : " on");
    b.querySelector(".lua").className = "lua" + (escuro ? " on" : "");
    b.setAttribute("aria-label", escuro ? "Mudar para o fundo claro" : "Mudar para o fundo escuro");
  }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.querySelector(".tema"); if (!b) return;
    pinta();
    b.addEventListener("click", function () {
      var novo = atual() === "dark" ? "light" : "dark";
      raiz.setAttribute("data-theme", novo);
      try { localStorage.setItem(chave, novo); } catch (e) {}
      pinta();
    });
  });
})();
