// Modalità di prova senza carte: si attiva solo aprendo il sito con "?prova" nell'indirizzo.
// Resta in mano solo l'Artefatto, per tutti (giocatore e IA). Niente Mostrissimi da evocare.
(function () {
  "use strict";
  if (typeof GameState === "undefined" || !/prova/i.test(location.search + location.hash)) return;
  var P = GameState.prototype;
  var soloArtefatto = function (g) {
    g.entities.forEach(function (e) {
      e.hand = e.hand.filter(function (c) { return c.type === "artefatto" || c.id === "artifact"; });
    });
  };
  // Toglie le carte appena arrivano: fine draft, fine turno e premi degli eventi
  ["_finishDraft", "endTurn", "resolveCardPick"].forEach(function (nome) {
    var vera = P[nome];
    P[nome] = function () {
      var r = vera.apply(this, arguments);
      soloArtefatto(this);
      return r;
    };
  });
  var stile = document.createElement("style");
  stile.textContent = "#mostrissimi-panel{display:none !important}";
  document.head.appendChild(stile);
  var v = document.getElementById("app-version");
  if (v) setTimeout(function () { v.textContent += " · PROVA"; }, 1000);
})();
