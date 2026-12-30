// Niente attacco passando da una casella inesplorata: chi ci finisce sopra si ferma lì.
// Vale per giocatore, IA e Caduti.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype, muovi = P.tryMoveOrAttack;
  P.tryMoveOrAttack = function (q, r) {
    var g = this, e = g.currentEntity, u = g.selectedUnit;
    var nemico = g.getUnitAt(Number(q), Number(r));
    if (!u || !g.moveMode || u.isWithered || !nemico || nemico.ownerId === e.id ||
        hexDistance(u.q, u.r, Number(q), Number(r)) <= 1) return muovi.apply(g, arguments);

    // Per avvicinarsi al nemico valgono solo le caselle già esplorate
    var tutte = g.getReachableCells, scartate = false, rimaste = false;
    g.getReachableCells = function (unit, entity) {
      var res = tutte.apply(this, arguments);
      res.cells.forEach(function (info, key) {
        var k = key.split(",").map(Number);
        var accanto = hexDistance(k[0], k[1], Number(q), Number(r)) === 1;
        if (!g.isCellDiscovered(k[0], k[1], entity)) { res.cells.delete(key); scartate = scartate || accanto; }
        else rimaste = rimaste || accanto;
      });
      if (scartate && !rimaste) g.addLog("Non puoi attaccare passando da una casella inesplorata.");
      return res;
    };
    try { return muovi.apply(g, arguments); }
    finally { delete g.getReachableCells; }
  };
})();
