// Ogni giocatore ricorda solo le caselle che ha esplorato lui (IA compresa).
// I Caduti e i Circoli del Cadutissimo continuano a usare la memoria comune. Non modifica il motore.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;
  var sue = function (e) { return e.scoperte || (e.scoperte = new Set()); };
  var annota = function (e) { e.field.forEach(function (u) { sue(e).add(u.q + "," + u.r); }); };
  // Esegue fn facendole vedere solo le caselle scoperte da e
  function conLeSue(g, e, fn) {
    if (!g || !e || e.isFallen) return fn();
    var comuni = g.flippedCells;
    g.flippedCells = sue(e);
    try { return fn(); } finally { g.flippedCells = comuni; }
  }

  var scoperta = P.isCellDiscovered;
  P.isCellDiscovered = function (q, r, e) {
    var g = this, a = arguments;
    return conLeSue(g, e, function () { return scoperta.apply(g, a); });
  };
  // Ci si muove solo fin dove si vede (i Caduti restano al loro passo singolo)
  var raggiunge = P.getReachableCells;
  P.getReachableCells = function (unit, entity) {
    var r = raggiunge.apply(this, arguments), g = this;
    if (entity && !entity.isFallen) r.cells.forEach(function (info, key) {
      var k = key.split(",").map(Number);
      if (!g.isVisibleTo(entity, k[0], k[1])) r.cells.delete(key);
    });
    return r;
  };
  // A fine turno (e all'uscita dal teletrasporto) si segnano le caselle delle proprie creature
  ["endTurn", "completeTeleportStep"].forEach(function (nome) {
    var vera = P[nome];
    if (!vera) return;
    P[nome] = function () {
      var e = this.currentEntity;
      if (e) annota(e);
      var r = vera.apply(this, arguments);
      if (e) annota(e);
      return r;
    };
  });
  // Salvataggio della partita
  var salva = P.toSaveData;
  P.toSaveData = function () {
    var d = salva.apply(this, arguments), g = this;
    (d.entities || []).forEach(function (ed) {
      var e = g.getEntityById(ed.id);
      if (e) ed.scoperte = Array.from(sue(e));
    });
    return d;
  };
  var carica = GameState.fromSaveData;
  GameState.fromSaveData = function (data) {
    var g = carica.apply(this, arguments);
    (data.entities || []).forEach(function (ed) {
      var e = g.getEntityById(ed.id);
      // Salvataggi vecchi: si parte dalla memoria comune, per non cambiare la partita in corso
      if (e) e.scoperte = new Set(ed.scoperte || data.flippedCells || []);
    });
    return g;
  };
  // Disegno della mappa: il "?" resta finché non l'ha esplorata il giocatore
  if (typeof MapRenderer !== "undefined") {
    var disegna = MapRenderer.render;
    MapRenderer.render = function () {
      var m = this, a = arguments, g = m.game;
      var umano = g && g.entities.find(function (e) { return e.isHuman; });
      return conLeSue(g, umano, function () { return disegna.apply(m, a); });
    };
  }
})();
