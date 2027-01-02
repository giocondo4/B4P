// IA a punti: ogni azione ha un valore e l'IA sceglie quella che vale di più.
// Tre caratteri. Non modifica il motore.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;

  // ---------- TABELLA DEI PUNTI ----------
  var BASE = { uccide: 50, uccideArtefatto: 40, danno: 4, dannoArtefatto: 4, perde: -30, perdeArtefatto: -100,
    ferito: -1, feritoArtefatto: -4, verso: 4, versoArtefatto: 4, minaccia: -10, artefattoLontano: 6,
    artefattoEsposto: -40, scorta: 1, tempio: -8, centro: 1, esplora: 3, mana: 1, magiaArtefatto: 20,
    uccideCaduto: 30, portatorePV: 2, portatoreLontano: 1 };
  var CARATTERI = [
    { nome: "equilibrato", w: {} },
    { nome: "aggressivo", w: { uccide: 70, uccideArtefatto: 80, danno: 6, dannoArtefatto: 8, perde: -20, verso: 5, versoArtefatto: 8, minaccia: -3, scorta: 0.5 } },
    { nome: "prudente", w: { uccide: 45, perde: -50, minaccia: -25, verso: 2, versoArtefatto: 2, scorta: 3, artefattoLontano: 10, artefattoEsposto: -60 } }
  ];
  function carattere(g, ai) {
    var i = g.entities.filter(function (e) { return !e.isHuman; }).indexOf(ai);
    var c = CARATTERI[Math.max(0, i) % CARATTERI.length];
    return { nome: c.nome, w: Object.assign({}, BASE, c.w) };
  }

  var forza = function (u) { return (u.atk || 0) + (u.permanentAtkBonus || 0); };
  var costo = function (c) { return c.currentCost !== undefined ? c.currentCost : (c.cost || 0); };
  var fermo = function (g) { return g.phase !== "playing" || !!g.pendingTrap || !!g.pendingTrapWindow; };
  function nemici(g, ai) {
    var r = [];
    g.entities.forEach(function (e) {
      // Nebbia di guerra: come il giocatore, vede solo le creature nel suo campo visivo
      if (e !== ai) e.field.forEach(function (u) { if (g.isUnitVisibleTo(ai, u)) r.push({ u: u, e: e }); });
    });
    return r;
  }
  // Un Caduto "serve" colpirlo se è vicino al proprio portatore dell'Artefatto o accanto a una propria creatura
  function pericoloso(ai, f) {
    return ai.field.some(function (x) {
      return hexDistance(x.q, x.r, f.u.q, f.u.r) <= (x.instanceId === ai.artifactAttachedTo ? 2 : 1);
    });
  }
  function valoreAttacco(ai, u, f, W) {
    var danno = Math.max(0, forza(u) - (f.u.shields || 0)), uccide = danno >= (f.u.currentHp || 1);
    var ritorno = uccide ? 0 : Math.max(0, forza(f.u) - (u.shields || 0)), muore = ritorno >= (u.currentHp || 1);
    var art = f.e.artifactAttachedTo === f.u.instanceId, mio = ai.artifactAttachedTo === u.instanceId;
    var s = uccide ? (f.e.isFallen && !pericoloso(ai, f) ? W.uccideCaduto : W.uccide) + (art ? W.uccideArtefatto : 0) : danno * (W.danno + (art ? W.dannoArtefatto : 0));
    return s + (muore ? W.perde + (mio ? W.perdeArtefatto : 0) : ritorno * (W.ferito + (mio ? W.feritoArtefatto : 0)));
  }
  function valorePosizione(ai, u, q, r, W, fs) {
    var mio = ai.artifactAttachedTo === u.instanceId, s = 0, vicino = 99, vicinoArt = 99, minaccia = 0;
    fs.forEach(function (f) {
      var x = hexDistance(q, r, f.u.q, f.u.r);
      // I Caduti lontani non si inseguono; il portatore però li evita
      if (!f.e.isFallen || mio) vicino = Math.min(vicino, x);
      if (f.e.artifactAttachedTo === f.u.instanceId) vicinoArt = Math.min(vicinoArt, x);
      if (x <= 1) minaccia = Math.max(minaccia, forza(f.u) >= (u.currentHp || 1) ? 1 : 0.4);
    });
    if (mio) s += W.artefattoLontano * Math.min(vicino, 6) + W.artefattoEsposto * minaccia;
    else {
      if (vicino < 99) s -= W.verso * vicino;
      if (vicinoArt < 99) s -= W.versoArtefatto * vicinoArt;
      s += W.minaccia * minaccia;
      var p = ai.field.find(function (x) { return x.instanceId === ai.artifactAttachedTo; });
      if (p) s -= W.scorta * Math.min(hexDistance(q, r, p.q, p.r), 6);
    }
    if (ai.templeKey === q + "," + r) s += W.tempio;
    return s - W.centro * hexDistance(q, r, 0, 0);
  }

  function lega(g, ai, W) {
    if (fermo(g) || ai.hasArtifactOnField() || !ai.field.length) return;
    var a = ai.hand.find(function (c) { return c.id === "artifact" || c.type === "artefatto"; });
    if (!a || !ai.canPay(a.currentCost || 0)) return;
    var fs = nemici(g, ai);
    var voto = function (u) {
      return (u.currentHp || 0) * W.portatorePV + Math.min.apply(null, [6].concat(fs.map(function (f) { return hexDistance(u.q, u.r, f.u.q, f.u.r); }))) * W.portatoreLontano;
    };
    g.selectedCard = a; g.attachMode = true;
    g.attachArtifactToUnit(ai.field.slice().sort(function (x, y) { return voto(y) - voto(x); })[0].instanceId);
  }
  function evoca(g, ai) {
    if (fermo(g)) return;
    var posto = g._findPlacementHex(ai);
    if (!posto) return;
    var val = function (c) { return (c.atk || 0) + (c.hp || 0) + (c.cost || 0); };
    var m = ai.hand.filter(function (c) { return c.type === "mostro" && ai.canPay(costo(c)); })
      .sort(function (a, b) { return val(b) - val(a); })[0];
    if (m) { g.selectedCard = m; g.playMode = true; g.playCardOnHex(posto[0], posto[1]); }
  }
  // Le benedizioni (PV, scudo, ATK) vanno sulle proprie creature, danni e distruzione sui nemici visibili
  function maledici(g, ai, W) {
    if (fermo(g)) return;
    var proprie = ai.field.map(function (u) { return { u: u, e: ai }; });
    var visibili = nemici(g, ai).filter(function (f) { return !f.e.isFallen || pericoloso(ai, f); });
    var bersagli = function (c) { return /heal|shield|atk/.test(c.effectId) ? proprie : visibili; };
    var c = ai.hand.filter(function (c) { return c.type === "maledizione" && ai.canPay(costo(c)) && (!c.needsTarget || bersagli(c).length); })
      .sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
    if (!c) return;
    var val = function (f) { return (f.e.artifactAttachedTo === f.u.instanceId ? W.magiaArtefatto : 0) + (f.u.atk || 0) + (f.u.currentHp || 0); };
    g.selectedCard = c; g.playMode = true;
    g.playCardOnHex(0, 0); // stesso percorso del giocatore
    if (!g.targetMode) return;
    var scelti = bersagli(c).slice().sort(function (a, b) { return val(b) - val(a); }).slice(0, c.multiTarget || 1);
    scelti.forEach(function (f) { if (g.targetMode) g.selectTargetUnit(f.u); });
    if (g.targetMode) g.confirmSpellCast(true);
  }

  function gioca(g, ai, W) {
    lega(g, ai, W); evoca(g, ai); lega(g, ai, W);
    maledici(g, ai, W);
    var mosse = new Set();
    for (var n = 0; n < 30 && !fermo(g); n++) {
      var fs = nemici(g, ai), meglio = null;
      var proponi = function (s, u, q, r, mv) { if (s > 0 && (!meglio || s > meglio.s)) meglio = { s: s, u: u, q: q, r: r, mv: mv }; };
      ai.field.forEach(function (u) {
        if (u.isWithered) return;
        if (!u.movedThisTurn || ai.canPay(1)) fs.forEach(function (f) {
          if (hexDistance(u.q, u.r, f.u.q, f.u.r) === 1) proponi(valoreAttacco(ai, u, f, W), u, f.u.q, f.u.r);
        });
        if (mosse.has(u.instanceId) || !g.isCellDiscovered(u.q, u.r, ai)) return;
        var evento = function (q, r) { return g.valoreEvento ? g.valoreEvento(ai, u, q, r) : 0; };
        var qui = valorePosizione(ai, u, u.q, u.r, W, fs) + evento(u.q, u.r);
        g.getReachableCells(u, ai).cells.forEach(function (info, key) {
          var k = key.split(",").map(Number), nebbia = !g.isCellDiscovered(k[0], k[1], ai);
          var s = valorePosizione(ai, u, k[0], k[1], W, fs) - qui + evento(k[0], k[1]) + (nebbia ? W.esplora : 0) - W.mana * info.cost;
          if (!nebbia && info.cost + 1 <= ai.mana) {
            var a = 0;
            fs.forEach(function (f) { if (hexDistance(k[0], k[1], f.u.q, f.u.r) === 1) a = Math.max(a, valoreAttacco(ai, u, f, W)); });
            s += a * 0.8;
          }
          proponi(s, u, k[0], k[1], true);
        });
      });
      if (!meglio) break;
      var u = meglio.u, prima = [u.q, u.r, ai.mana];
      if (meglio.mv) mosse.add(u.instanceId);
      g.selectedUnit = u; g.moveMode = true;
      g.tryMoveOrAttack(meglio.q, meglio.r);
      if (prima[0] === u.q && prima[1] === u.r && prima[2] === ai.mana && !u.isWithered) { mosse.add(u.instanceId); n += 3; }
      lega(g, ai, W);
    }
    evoca(g, ai); lega(g, ai, W);
  }

  // Chiude il turno come fa il motore
  function chiudi(g) {
    if (g._aiEndTurnTimeout) clearTimeout(g._aiEndTurnTimeout);
    g._aiEndTurnTimeout = setTimeout(async function () {
      g._aiEndTurnTimeout = null;
      g._aiTurnLock = false;
      g.targetMode = null;
      g.pendingSpellTarget = null;
      if (window.waitForPopups) {
        try { await Promise.race([window.waitForPopups(), new Promise(function (r) { setTimeout(r, 2500); })]); } catch (e) { /* ignora */ }
      }
      if (!(g.currentEntity && g.currentEntity.isHuman)) {
        try { g.endTurn(); } catch (e) { console.error("endTurn IA", e); }
      }
      if (window.onGameUpdate) window.onGameUpdate();
      if (g.phase === "ended" && window.onGameEnd) window.onGameEnd(g);
      else if (g.currentEntity && !g.currentEntity.isHuman && g.phase === "playing") setTimeout(function () { g.runAITurn(); }, 400);
    }, 500);
  }

  // I Caduti usano il motore: la nebbia non li deve bloccare
  var sceglie = false, regoleVere = 0;
  var vera = P.isCellDiscovered, raggiunge = P.getReachableCells, muove = P.tryMoveOrAttack, delMotore = P.runAITurn;
  P.isCellDiscovered = function (q, r, e) {
    if (sceglie && !regoleVere && e && !e.isHuman) return true;
    return vera.apply(this, arguments);
  };
  P.getReachableCells = function () {
    regoleVere++;
    try { return raggiunge.apply(this, arguments); } finally { regoleVere--; }
  };
  P.tryMoveOrAttack = function () {
    regoleVere++;
    try { return muove.apply(this, arguments); } finally { regoleVere--; }
  };

  P.runAITurn = function () {
    var ai = this.currentEntity;
    if (this._aiTurnLock || this.pendingTrapWindow || this.pendingTrap) return;
    if (!ai || ai.isHuman || this.phase !== "playing") return;
    if (ai.isFallen) {
      sceglie = true;
      try { return delMotore.apply(this, arguments); } finally { sceglie = false; }
    }
    this._aiTurnLock = true;
    this.targetMode = this.pendingSpellTarget = this.pendingMovePath = null;
    this.moveMode = this.playMode = this.attachMode = false;
    var c = carattere(this, ai);
    this.addLog(ai.name + " (" + c.nome + ") sta pensando...");
    try { gioca(this, ai, c.w); } catch (e) { console.error("IA punti", e); }
    this.selectedUnit = this.selectedCard = null;
    this.moveMode = false;
    // Se aspetta la trappola del giocatore, il turno si chiude dopo la sua risposta
    if (!(this.pendingTrap && this.pendingTrap.owner.isHuman)) chiudi(this);
  };
})();
