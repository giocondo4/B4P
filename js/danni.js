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
