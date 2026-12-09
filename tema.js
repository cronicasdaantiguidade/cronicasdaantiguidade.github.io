/* Claro e escuro do site: abre no claro (design principal) até a pessoa escolher o escuro; a escolha fica guardada neste navegador. */
(function () {
  var raiz = document.documentElement, chave = "cronicas-tema";
  var ROT = { pt: ["Mudar para o fundo claro", "Mudar para o fundo escuro"], en: ["Switch to the light background", "Switch to the dark background"], es: ["Cambiar al fondo claro", "Cambiar al fondo oscuro"] };
  function salvo() { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function atual() { return raiz.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
  // 08/12/2026 (Paulo): o claro e o design principal; o escuro so quando a pessoa escolhe.
  var s = salvo(); raiz.setAttribute("data-theme", s === "dark" ? "dark" : "light");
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
/* v1.1 · 09/12/2026 · o clique do mouse não deixa o botão em foco (sem o destaque do Chrome); o teclado segue igual */
document.addEventListener("mousedown", function (ev) {
  var b = ev.target.closest && ev.target.closest("button, a[href]");
  if (b && !b.matches("input, select, textarea")) ev.preventDefault();
}, true);
