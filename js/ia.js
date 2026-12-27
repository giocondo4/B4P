// Correzione IA: senza questa, considera la nebbia vietata e le sue creature restano ferme sul Tempio.
// Non modifica il motore: mentre l'IA sceglie DOVE andare, la nebbia non la spaventa;
// il movimento vero segue le regole normali (chi esplora diventa avvizzito).
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype, sceglie = false, regoleVere = 0;
  var vera = P.isCellDiscovered, raggiunge = P.getReachableCells, muove = P.tryMoveOrAttack, turno = P.runAITurn;

  P.isCellDiscovered = function (q, r, e) {
    if (sceglie && !regoleVere && e && !e.isHuman) return true;
    return vera.apply(this, arguments);
  };
  P.getReachableCells = function (unit, e) {
    // una sola mossa per creatura a turno, per non fare avanti e indietro
    if (sceglie && !regoleVere && unit && unit.movedThisTurn) return { cells: new Map(), attackTargets: [] };
    regoleVere++;
    try { return raggiunge.apply(this, arguments); } finally { regoleVere--; }
  };
  P.tryMoveOrAttack = function () {
    regoleVere++;
    try { return muove.apply(this, arguments); } finally { regoleVere--; }
  };
  // Prima libera il proprio Tempio, altrimenti non può evocare mostri
  function liberaTempio(g) {
    var ai = g.currentEntity;
    if (g._aiTurnLock || g.winner || !ai || ai.isHuman || ai.isFallen || !ai.templeKey) return;
    if (!ai.hand.some(function (c) { return c.type === "mostro" && ai.canPay(c.currentCost !== undefined ? c.currentCost : c.cost); })) return;
    var t = ai.templeKey.split(",").map(Number), u = g.getUnitAt(t[0], t[1]);
    if (!u || u.ownerId !== ai.id || u.isWithered || u.movedThisTurn) return;
    var meta = null, voto = 1e9;
    raggiunge.call(g, u, ai).cells.forEach(function (info, key) {
      var c = key.split(",").map(Number);
      // passo più economico, meglio se già scoperto e verso il centro
      var v = (info.cost || 0) * 100 + (vera.call(g, c[0], c[1], ai) ? 0 : 50) + (Math.abs(c[0]) + Math.abs(c[1]) + Math.abs(c[0] + c[1])) / 2;
      if (v < voto) { voto = v; meta = c; }
    });
    if (!meta) return;
    g.selectedUnit = u; g.moveMode = true;
    g.tryMoveOrAttack(meta[0], meta[1]);
  }
  // Dopo il movimento: chi è arrivato a contatto attacca (costa 1 mana, come per il giocatore)
  function attaccaDopoMossa(g) {
    var ai = g.currentEntity;
    ai.field.slice().forEach(function (u) {
      if (g.pendingTrap || g.pendingTrapWindow || g.phase !== "playing") return;
      if (ai.field.indexOf(u) < 0 || !u.movedThisTurn || u.isWithered || !ai.canPay(1)) return;
      var scelto = null, migliore = 0;
      g._hexesInRange(u.q, u.r, 1).forEach(function (h) {
        var n = g.getUnitAt(h[0], h[1]);
        if (!n || n.ownerId === ai.id) return;
        var forza = (u.atk || 0) + (u.permanentAtkBonus || 0), eo = g.getEntityById(n.ownerId);
        // stessi criteri di prudenza del motore
        var voto = forza >= (n.currentHp || 1) ? 50 : forza * 2;
        if ((n.atk || 0) + (n.permanentAtkBonus || 0) >= (u.currentHp || 1)) voto -= 30;
        if (eo && eo.isHuman) voto += 15;
        if (eo && eo.artifactAttachedTo === n.instanceId) voto += 10;
        if (voto > migliore) { migliore = voto; scelto = h; }
      });
      if (!scelto) return;
      g.selectedUnit = u; g.moveMode = true;
      g.tryMoveOrAttack(scelto[0], scelto[1]);
    });
  }
  P.runAITurn = function () {
    try { liberaTempio(this); } catch (e) { console.warn("IA tempio", e); }
    sceglie = true;
    var libero = !this._aiTurnLock, chi = this.currentEntity, esito;
    try { esito = turno.apply(this, arguments); } finally { sceglie = false; }
    if (libero && this._aiTurnLock && chi && this.currentEntity === chi && !chi.isFallen) {
      try { attaccaDopoMossa(this); } catch (e) { console.warn("IA attacco", e); }
    }
    return esito;
  };
})();
