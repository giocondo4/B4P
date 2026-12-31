// Teletrasporto automatico: nessuna scelta, si esce in una casella a caso accanto al portale di arrivo.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype, risolvi = P._resolveTeleportsForEntity, passo = P._applyTeleportStep;
  // Il giocatore segue la stessa strada dell'IA: i passi di uscita si fanno da soli
  P._resolveTeleportsForEntity = function (entity) {
    var umano = entity.isHuman;
    entity.isHuman = false;
    try { return risolvi.apply(this, arguments); }
    finally { entity.isHuman = umano; }
  };
  // Due creature non possono uscire nella stessa casella
  P._applyTeleportStep = function (step, q, r) {
    if (this.getUnitAt(q, r)) {
      var libere = this._legalTeleportExitSteps(step.q, step.r);
      if (!libere.length) return false;
      var scelta = libere[Math.floor(Math.random() * libere.length)];
      step.legal = libere;
      q = scelta[0]; r = scelta[1];
    }
    return passo.call(this, step, q, r);
  };
})();
