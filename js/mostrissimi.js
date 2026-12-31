// Mostrissimi 2.2: una carta di prova sempre disponibile.
// Evento sull'Altare a fine turno: serve una propria creatura sull'Altare e i sacrifici scritti sulla carta
// (quella compresa). Si può sacrificare anche chi porta l'Artefatto: l'Artefatto torna in mano (costa 3 di più).
// Il Mostrissimo nasce sull'Altare o sul proprio Tempio. Stesse regole per giocatore e IA.
(function () {
  "use strict";
  if (typeof GameState === "undefined" || typeof MOSTRISSIMI === "undefined") return;
  var P = GameState.prototype;
  var CARTA = { id: "ms_prova", name: "Colosso di Sabbia", type: "mostrissimo", color: "yellow", cost: 0,
    sacrifice: 5, atk: 5, hp: 5, effectId: null,
    effect: "Come si evoca: finisci il turno con una tua creatura sull'Altare e almeno 5 creature, poi accetta l'evento sull'Altare. Sacrifica 5 creature (quella sull'Altare compresa): il Colosso nasce sull'Altare o sul tuo Tempio. Se sacrifichi chi porta l'Artefatto, la corona torna in mano e costa 3 mana in più." };
  MOSTRISSIMI.splice(0, MOSTRISSIMI.length, CARTA);

  var creatura = function (u) { return u.type === "mostro" || u.type === "mostrissimo" || u.id === "token_free"; };
  var sue = function (e) { return e.field.filter(creatura); };
  var sullAltare = function (e) { return sue(e).find(function (u) { return u.q === 0 && u.r === 0; }); };
  var possibile = function (e, m) { return !!sullAltare(e) && sue(e).length >= m.sacrifice; };

  function tempio(g, e, vittime) {
    if (!e.templeKey) return null;
    var p = e.templeKey.split(",").map(Number), occ = g.getUnitAt(p[0], p[1]);
    return !occ || vittime.indexOf(occ) >= 0 ? p : null;
  }

  var porta = function (e, vittime) { return vittime.some(function (u) { return u.instanceId === e.artifactAttachedTo; }); };
  var carta = function (e) { return e.hand.find(function (c) { return c.id === "artifact" || c.type === "artefatto"; }); };
  // Quanto costerà rimettere la corona dopo averla sacrificata
  var nuovoCosto = function (e) { var a = e.artifact || {}; return (a.currentCost !== undefined ? a.currentCost : a.cost || 0) + 3; };

  function nasce(g, e, m, vittime, dove) {
    vittime.forEach(function (u) { g.addLog("Sacrificato: " + u.name + " su (" + u.q + "," + u.r + ")"); g._destroyUnit(u); });
    var unit = Object.assign({}, m, { instanceId: m.id + "_" + e.id + "_" + g.turnNumber + "_" + Math.random().toString(36).slice(2, 6),
      q: dove[0], r: dove[1], currentHp: m.hp, shields: 0, ownerId: e.id, permanentAtkBonus: 0, movedThisTurn: false, isWithered: true });
    e.field.push(unit);
    g._revealAround(e, unit.q, unit.r, 2);
    g.addLog(e.name + " evoca " + m.name + (dove[0] === 0 && dove[1] === 0 ? " sull'Altare!" : " sul proprio Tempio!"), true);
    if (g._checkCadutissimoSites) g._checkCadutissimoSites();
    return unit;
  }

  // ---------- Finestre dell'evento (giocatore) ----------
  function finestra(titolo, testo, scelte) {
    chiudiFinestra();
    var o = document.createElement("div");
    o.id = "evento-altare";
    o.style.cssText = "position:fixed;inset:0;z-index:6500;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;padding:20px";
    var box = document.createElement("div");
    box.style.cssText = "width:100%;max-width:380px;max-height:100%;overflow:auto;background:#1b1424;border:2px solid #9a7a2e;border-radius:14px;padding:18px;text-align:center;color:#eadfc0";
    box.innerHTML = '<div style="font-weight:800;font-size:1.15rem;color:#f2cf6b;margin-bottom:10px">' + titolo + '</div><div style="margin-bottom:12px;line-height:1.5">' + testo + "</div>";
    scelte.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn"; b.textContent = c[0];
      b.style.cssText = "width:100%;margin-top:8px";
      b.onclick = function () { chiudiFinestra(); c[1](); };
      box.appendChild(b);
    });
    o.appendChild(box);
    document.body.appendChild(o);
  }
  function chiudiFinestra() { var o = typeof document.getElementById === "function" && document.getElementById("evento-altare"); if (o) o.remove(); }
  function aggiorna() {
    if (window.onGameUpdate) window.onGameUpdate();
    if (typeof MapRenderer !== "undefined") MapRenderer.render();
  }
  function azzera(g) {
    g.sacrificeMode = false; g.sacrificeCard = null; g.sacrificeCount = 0; g.sacrificeNeeded = 0; g.sacrifici = [];
  }
  function chiudiTurno(g, e) {
    azzera(g); g.evAltare = null; g.altareDeciso = g.turnNumber;
    g._finishEndTurn(e);
    aggiorna();
  }

  function chiedi(g, e) {
    finestra("Evento sull'Altare", "Vuoi fare l'evento sull'Altare ed evocare un Mostrissimo?", [
      ["Sì", function () { scegli(g, e); }],
      ["No", function () { chiudiTurno(g, e); }]
    ]);
  }
  function scegli(g, e) {
    var carte = g.mostrissimiPool.filter(function (m) { return possibile(e, m); });
    finestra("Scegli il Mostrissimo", "Poi tocca sulla mappa le creature da sacrificare.", carte.map(function (m) {
      return [m.name + " — " + m.atk + "/" + m.hp + " — sacrifici " + m.sacrifice, function () { sacrifica(g, e, m); }];
    }).concat([["Annulla", function () { chiudiTurno(g, e); }]]));
  }
  function sacrifica(g, e, m) {
    g.selectedCard = null; g.selectedUnit = null; g.moveMode = false; g.playMode = false; g.attachMode = false;
    g.sacrificeMode = true; g.sacrificeCard = m; g.sacrificeNeeded = m.sacrifice;
    g.sacrifici = [sullAltare(e)]; g.sacrificeCount = 1;
    g.addLog("Evocazione " + m.name + ": tocca altre " + (m.sacrifice - 1) + " creature da sacrificare.");
    aggiorna();
    if (g.sacrificeCount >= m.sacrifice) dove(g, e, m);
  }
  function dove(g, e, m) {
    var vittime = g.sacrifici.slice(), t = tempio(g, e, vittime);
    var corona = porta(e, vittime), costo = corona ? nuovoCosto(e) : 0;
    var evoca = function (cella) {
      azzera(g); nasce(g, e, m, vittime, cella);
      if (!corona) { chiudiTurno(g, e); return; }
      // La corona è in mano: il turno resta aperto per rimetterla
      g.evAltare = null; g.altareDeciso = g.turnNumber;
      g.addLog("La corona è tornata in mano (costo " + costo + "): rimettila su una creatura, poi premi Termina.", true);
      aggiorna();
      finestra("La corona è tornata in mano", "Rimettila su una creatura (costa " + costo + " mana) e poi premi Termina.", [["Ho capito", function () {}]]);
    };
    g.sacrificeMode = false;
    aggiorna();
    var testo = m.name;
    if (corona) testo += "<br><br>Sacrifichi la corona: torna in mano e costa " + costo + " mana." +
      (e.mana < costo ? "<br><b style='color:#ff8a65'>Hai solo " + e.mana + " mana: non potrai rimetterla e diventerai un Caduto.</b>" : "");
    var scelte = [["Sull'Altare", function () { evoca([0, 0]); }]];
    if (t) scelte.push(["Sul mio Tempio", function () { evoca(t); }]);
    scelte.push(["Annulla", function () { chiudiTurno(g, e); }]);
    finestra("Dove lo evochi?", testo, scelte);
  }

  P.sacrificeUnitForMostrissimo = function (unit) {
    var e = this.currentEntity, m = this.sacrificeCard;
    if (!this.sacrificeMode || !m || !unit || unit.ownerId !== e.id || !creatura(unit)) return false;
    var i = this.sacrifici.indexOf(unit);
    if (i === 0) return false; // quella sull'Altare è già contata
    if (i > 0) this.sacrifici.splice(i, 1); else this.sacrifici.push(unit);
    this.sacrificeCount = this.sacrifici.length;
    if (this.sacrificeCount >= m.sacrifice) dove(this, e, m);
    return true;
  };
  P.cancelSacrificeMode = function () {
    if (!this.evAltare) return false;
    this.addLog("Evocazione annullata.");
    chiudiTurno(this, this.currentEntity);
    return true;
  };
  P.startMostrissimoSacrifice = function () { return false; }; // si evoca solo con l'evento di fine turno

  // Mentre l'evento è aperto non si può premere di nuovo "Termina"
  var fineTurno = P.endTurn;
  P.endTurn = function () {
    if (this.evAltare) { this.addLog("Risolvi prima l'evento sull'Altare."); return; }
    return fineTurno.apply(this, arguments);
  };

  var eventi = P._runEndTurnEvents;
  P._runEndTurnEvents = function (e) {
    var r = eventi.apply(this, arguments), g = this;
    if (r || !e || e.isFallen || g.phase !== "playing") return r;
    if (!g.mostrissimiPool.some(function (m) { return possibile(e, m); })) return false;
    if (!e.isHuman) { evocaIA(g, e); return false; }
    if (g.altareDeciso === g.turnNumber) return false;
    g.evAltare = { entityId: e.id };
    chiedi(g, e);
    return true;
  };

  // ---------- IA ----------
  function evocaIA(g, e) {
    g.mostrissimiPool.some(function (m) {
      if (!possibile(e, m)) return false;
      var alt = sullAltare(e), art = e.artifactAttachedTo;
      // prima le più deboli; chi porta l'Artefatto solo se serve
      var altre = sue(e).filter(function (u) { return u !== alt; }).sort(function (a, b) {
        return (a.instanceId === art) - (b.instanceId === art) || (a.atk + a.currentHp) - (b.atk + b.currentHp);
      });
      var vittime = [alt].concat(altre.slice(0, m.sacrifice - 1));
      var corona = porta(e, vittime);
      // sacrifica la corona solo se poi può rimetterla
      if (corona && e.mana < nuovoCosto(e)) return false;
      var unit = nasce(g, e, m, vittime, [0, 0]);
      if (corona && carta(e)) { g.selectedCard = carta(e); g.attachMode = true; g.attachArtifactToUnit(unit.instanceId); }
      return true;
    });
  }
  function versoAltare(g, e) {
    var serve = Math.min.apply(null, g.mostrissimiPool.map(function (m) { return m.sacrifice; }));
    if (g.phase !== "playing" || g.getUnitAt(0, 0) || sue(e).length < serve) return;
    sue(e).some(function (u) {
      if (u.instanceId === e.artifactAttachedTo || u.isWithered || !g.getReachableCells(u, e).cells.has("0,0")) return false;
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
    var r = turnoIA.apply(this, arguments);
    if (tocca && g.currentEntity === e) versoAltare(g, e);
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
        '<div class="meta" style="white-space:normal">' + m.effect + '</div></div>';
    }).join("");
  };
})();
