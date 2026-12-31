// Mostrissimi 2.2: una carta di prova sempre disponibile.
// Serve una propria creatura sull'Altare; i sacrifici (quella compresa) sono scritti sulla carta.
// Chi porta l'Artefatto non si sacrifica. Stesse regole per giocatore e IA.
(function () {
  "use strict";
  if (typeof GameState === "undefined" || typeof MOSTRISSIMI === "undefined") return;
  var P = GameState.prototype;
  var CARTA = { id: "ms_prova", name: "Colosso di Sabbia", type: "mostrissimo", color: "yellow", cost: 0,
    sacrifice: 5, atk: 5, hp: 5, effectId: null,
    effect: "Come si evoca: porta una tua creatura sull'Altare e sacrifica 5 creature (quella sull'Altare compresa). Chi porta l'Artefatto non si può sacrificare. Il Colosso nasce sull'Altare e si muove dal turno dopo." };
  MOSTRISSIMI.splice(0, MOSTRISSIMI.length, CARTA);

  var creatura = function (u) { return u.type === "mostro" || u.type === "mostrissimo" || u.id === "token_free"; };
  var libere = function (e) { return e.field.filter(function (u) { return creatura(u) && u.instanceId !== e.artifactAttachedTo; }); };
  var sullAltare = function (e) { return libere(e).find(function (u) { return u.q === 0 && u.r === 0; }); };

  // Perché non si può evocare (stringa vuota = si può)
  function ostacolo(g, e, m) {
    if ((g.mostrissimiSummonedThisTurn || 0) >= 1) return "Puoi evocare un solo Mostrissimo per turno.";
    if (!sullAltare(e)) return "Devi avere una tua creatura sull'Altare (non quella con l'Artefatto).";
    if (libere(e).length < m.sacrifice) return "Non hai abbastanza creature: ne servono " + m.sacrifice + ", compresa quella sull'Altare (l'Artefatto non conta).";
    return "";
  }

  function nasce(g, e, m, vittime) {
    vittime.forEach(function (u) { g.addLog("Sacrificato: " + u.name + " su (" + u.q + "," + u.r + ")"); g._destroyUnit(u); });
    var unit = Object.assign({}, m, { instanceId: m.id + "_" + e.id + "_" + g.turnNumber + "_" + Math.random().toString(36).slice(2, 6),
      q: 0, r: 0, currentHp: m.hp, shields: 0, ownerId: e.id, permanentAtkBonus: 0, movedThisTurn: false, isWithered: true });
    e.field.push(unit);
    g._revealAround(e, 0, 0, 2);
    g.mostrissimiSummonedThisTurn = (g.mostrissimiSummonedThisTurn || 0) + 1;
    g.addLog(e.name + " evoca " + m.name + " sull'Altare!", true);
    if (g._checkCadutissimoSites) g._checkCadutissimoSites();
  }

  function azzera(g) {
    g.sacrificeMode = false; g.sacrificeCard = null; g.sacrificeCount = 0; g.sacrificeNeeded = 0; g.sacrifici = [];
  }

  // ---------- Giocatore: prima sceglie tutte le creature, poi si sacrificano insieme ----------
  P.startMostrissimoSacrifice = function (m) {
    var e = this.currentEntity;
    if (!e || !e.isHuman || e.isFallen || this.phase !== "playing") return false;
    if (this.sacrificeMode || this.playMode || this.moveMode || this.attachMode) { this.addLog("Termina l'azione in corso prima di evocare."); return false; }
    var no = ostacolo(this, e, m);
    if (no) { this.addLog(no); return false; }
    this.sacrificeMode = true; this.sacrificeCard = m; this.sacrificeNeeded = m.sacrifice;
    this.sacrifici = [sullAltare(e)]; this.sacrificeCount = 1;
    this.selectedCard = null; this.selectedUnit = null;
    this.addLog("Evocazione " + m.name + ": tocca altre " + (m.sacrifice - 1) + " creature da sacrificare.");
    return true;
  };
  P.sacrificeUnitForMostrissimo = function (unit) {
    var e = this.currentEntity, m = this.sacrificeCard;
    if (!this.sacrificeMode || !m || !unit || unit.ownerId !== e.id || !creatura(unit)) return false;
    if (unit.instanceId === e.artifactAttachedTo) { this.addLog("Puoi sacrificare solo creature senza Artefatto."); return false; }
    var i = this.sacrifici.indexOf(unit);
    if (i === 0) return false; // quella sull'Altare è già contata
    if (i > 0) this.sacrifici.splice(i, 1); else this.sacrifici.push(unit);
    this.sacrificeCount = this.sacrifici.length;
    if (this.sacrificeCount >= m.sacrifice) { var scelte = this.sacrifici.slice(); azzera(this); nasce(this, e, m, scelte); }
    return true;
  };
  var fineTurno = P.endTurn;
  P.endTurn = function () {
    if (this.sacrificeMode) azzera(this);
    return fineTurno.apply(this, arguments);
  };

  // ---------- IA ----------
  function evocaIA(g, e) {
    if (g.phase !== "playing") return false;
    return g.mostrissimiPool.some(function (m) {
      if (ostacolo(g, e, m)) return false;
      var alt = sullAltare(e);
      var altre = libere(e).filter(function (u) { return u !== alt; })
        .sort(function (a, b) { return (a.atk + a.currentHp) - (b.atk + b.currentHp); });
      nasce(g, e, m, [alt].concat(altre.slice(0, m.sacrifice - 1)));
      return true;
    });
  }
  function versoAltare(g, e) {
    var serve = Math.min.apply(null, g.mostrissimiPool.map(function (m) { return m.sacrifice; }));
    if (g.phase !== "playing" || g.getUnitAt(0, 0) || libere(e).length < serve) return;
    libere(e).some(function (u) {
      if (u.isWithered || !g.getReachableCells(u, e).cells.has("0,0")) return false;
      g.selectedUnit = u; g.moveMode = true;
      g.tryMoveOrAttack(0, 0);
      g.selectedUnit = null; g.moveMode = false;
      return u.q === 0 && u.r === 0;
    });
  }
  var turnoIA = P.runAITurn;
  P.runAITurn = function () {
    var e = this.currentEntity, g = this;
    var tocca = e && !e.isHuman && !e.isFallen && this.phase === "playing" && !this._aiTurnLock && !this.pendingTrap && !this.pendingTrapWindow;
    if (tocca) evocaIA(g, e);
    var r = turnoIA.apply(this, arguments);
    if (tocca && g.currentEntity === e) { versoAltare(g, e); evocaIA(g, e); }
    return r;
  };

  // Salvataggi vecchi: la carta di prova e creature al massimo 6/6
  var carica = GameState.fromSaveData;
  GameState.fromSaveData = function (data) {
    var g = carica.apply(this, arguments);
    g.mostrissimiPool = [Object.assign({ instanceId: CARTA.id + "_pool" }, CARTA)];
    g.entities.forEach(function (e) {
      e.field.forEach(function (u) {
        if (u.atk > 6) u.atk = 6;
        if (u.hp > 6) u.hp = 6;
        if (u.currentHp > 6) u.currentHp = 6;
      });
    });
    return g;
  };

  // ---------- La carta nel pannello ----------
  window.renderMostrissimi = function () {
    var el = document.getElementById("mostrissimi-panel"), g = window.game;
    if (!el || !g) return;
    el.innerHTML = (g.mostrissimiPool || []).map(function (m) {
      return '<div class="hand-card" style="margin-bottom:8px"><div class="name">' + m.name + '</div>' +
        '<div class="meta">Sacrifici: ' + m.sacrifice + ' • ' + m.atk + '/' + m.hp + '</div>' +
        '<button type="button" class="btn" data-evoca="' + m.id + '" style="width:100%;margin:4px 0">Evoca</button>' +
        '<div class="meta" style="white-space:normal">' + m.effect + '</div></div>';
    }).join("");
  };
  if (typeof document.addEventListener === "function") document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("[data-evoca]"), g = window.game;
    if (!t || !g) return;
    ev.stopPropagation();
    var fs = document.getElementById("fs-overlay");
    if (fs) fs.remove();
    var m = g.mostrissimiPool.find(function (x) { return x.id === t.getAttribute("data-evoca"); });
    if (m) g.startMostrissimoSacrifice(m);
    if (window.onGameUpdate) window.onGameUpdate();
    if (typeof MapRenderer !== "undefined") MapRenderer.render();
  }, true);
})();
