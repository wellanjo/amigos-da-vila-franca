// =============================================================
//  Libras (VLibras): ferramenta gratuita do Governo Federal que
//  traduz o texto em português para Libras com um avatar 3D.
//  - A pessoa liga em "Aa" (menu de acessibilidade) > "Ligar Libras".
//    Aí aparece o botão com o símbolo de mãos no canto da tela: toca
//    nele e depois em qualquer texto do app.
//  - Só aparece com o app em português (Libras é a língua de sinais
//    brasileira).
//  - Vem desligado: o avatar é pesado e gasta internet. Só baixa para
//    quem ligar.
//  - Precisa de internet: a tradução é feita pelos servidores do
//    governo (vlibras.gov.br). Sem internet, o botão não aparece.
//  - O VLibras precisa começar junto com a página, por isso ligar ou
//    desligar recarrega o app.
// =============================================================
(function () {
  "use strict";
  var CHAVE = "amigos_pref_libras";
  var caixa = document.querySelector("[vw]");
  var emPortugues = !!(window.I18N && window.I18N.lang === "pt");
  var ligado = false;
  try { ligado = JSON.parse(localStorage.getItem(CHAVE) || "false") === true; } catch (e) {}

  window.Libras = {
    disponivel: !!caixa && emPortugues,
    ligado: ligado && emPortugues,
    alternar: function () {
      try { localStorage.setItem(CHAVE, JSON.stringify(!this.ligado)); } catch (e) {}
      location.reload();
    }
  };

  if (!caixa) return;
  if (!window.Libras.ligado) { caixa.remove(); return; }

  caixa.hidden = false;
  var s = document.createElement("script");
  s.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
  s.async = true;
  s.onload = function () {
    try { new window.VLibras.Widget("https://vlibras.gov.br/app"); } catch (e) { caixa.remove(); }
  };
  s.onerror = function () { caixa.remove(); }; // sem internet: não mostra o botão
  document.head.appendChild(s);
})();
