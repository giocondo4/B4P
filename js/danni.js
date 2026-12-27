// Correzione: il motore chiama _applyDamage (magie, trappole, effetti di danno)
// ma la funzione non esiste, quindi il danno non veniva applicato.
(function () {
  "use strict";
  if (typeof GameState === "undefined" || GameState.prototype._applyDamage) return;
  GameState.prototype._applyDamage = function (unit, amount) {
    var ent = unit && this.getEntityById(unit.ownerId);
    if (!ent || amount <= 0 || !ent.field.some(function (u) { return u.instanceId === unit.instanceId; })) return;
    var scudo = Math.min(unit.shields || 0, amount);
    if (scudo) { unit.shields -= scudo; amount -= scudo; this.addLog("Scudo assorbe " + scudo + " danni"); }
    if (!amount) return;
    unit.currentHp = (unit.currentHp || 0) - amount;
    this.addLog(unit.name + " subisce " + amount + " → " + Math.max(0, unit.currentHp) + " PV");
    if (unit.currentHp <= 0) this._destroyUnit(unit);
  };
})();

// Nebbia di guerra: il giocatore non può scegliere, attaccare o scoprire creature che non vede.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype, bersaglio = P.selectTargetUnit, muovi = P.tryMoveOrAttack;
  function nascosta(g, unit) {
    var e = g.currentEntity;
    return !!(unit && e && e.isHuman && unit.ownerId !== e.id && !g.isUnitVisibleTo(e, unit));
  }
  P.selectTargetUnit = function (unit) {
    // Nessun messaggio: deve sembrare una casella vuota
    if (this.targetMode && nascosta(this, unit)) return false;
    return bersaglio.apply(this, arguments);
  };
  P.tryMoveOrAttack = function (q, r) {
    if (this.selectedUnit && this.moveMode && nascosta(this, this.getUnitAt(Number(q), Number(r)))) {
      this.addLog("Cella non raggiungibile con il mana attuale.");
      return false;
    }
    return muovi.apply(this, arguments);
  };
})();
