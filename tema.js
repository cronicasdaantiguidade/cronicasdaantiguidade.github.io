/* Claro e escuro do site: segue o aparelho até a pessoa escolher; a escolha fica guardada neste navegador. */
(function () {
  var raiz = document.documentElement, chave = "cronicas-tema";
  var ROT = { pt: ["Mudar para o fundo claro", "Mudar para o fundo escuro"], en: ["Switch to the light background", "Switch to the dark background"], es: ["Cambiar al fondo claro", "Cambiar al fondo oscuro"] };
  function salvo() { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function atual() { return raiz.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
  var s = salvo(); if (s === "dark" || s === "light") raiz.setAttribute("data-theme", s);
  function pinta() {
    var b = document.querySelector(".tema"); if (!b) return;
    var escuro = atual() === "dark";
    b.querySelector(".sol").className = "sol" + (escuro ? "" : " on");
    b.querySelector(".lua").className = "lua" + (escuro ? " on" : "");
    var r = ROT[raiz.getAttribute("data-lingua")] || ROT.pt;
    b.setAttribute("aria-label", escuro ? r[0] : r[1]);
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
