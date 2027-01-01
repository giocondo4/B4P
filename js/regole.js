// Regole di Battle for Penumbra che estendono il motore (js/game.js), in ordine di applicazione.

// ===================== 1. Carte, buste, eventi e tessere evento spenti =====================
// Carte, buste, eventi e tessere evento spenti (in attesa delle nuove regole): in mano resta solo l'Artefatto, per tutti.
// Per riaccenderli basta togliere "js/regole-spente.js" dall'elenco in js/config.js.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;
  var eArtefatto = function (c) { return c.type === "artefatto" || c.id === "artifact"; };
  var soloArtefatto = function (g) {
    g.entities.forEach(function (e) { e.hand = e.hand.filter(eArtefatto); });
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
  // Eventi ed effetti che fanno scartare una carta non possono togliere l'Artefatto
  ["_resolveTileEvent", "_resolveEffect"].forEach(function (nome) {
    var vera = P[nome];
    P[nome] = function () {
      var messi = this.entities.map(function (e) {
        var a = e.hand.filter(eArtefatto);
        e.hand = e.hand.filter(function (c) { return !eArtefatto(c); });
        return { e: e, a: a };
      });
      try { return vera.apply(this, arguments); }
      finally {
        messi.forEach(function (m) {
          if (m.a.length && !m.e.hand.some(eArtefatto)) m.e.hand = m.e.hand.concat(m.a);
        });
      }
    };
  });
  // Niente scelta delle buste: senza carte si parte subito
  var avviaDraft = P.startDraft;
  P.startDraft = function () {
    var r = avviaDraft.apply(this, arguments);
    for (var n = 0; n < 30 && this.phase === "draft"; n++) {
      var chi = this.getDraftCurrentPicker();
      if (!chi) break;
      if (chi.isHuman) this.draftPickPack(0); else this._processAIDraftPacks();
    }
    return r;
  };
  // Eventi delle caselle spenti (in attesa di rivederli); il teletrasporto resta
  P._collectEventOptions = function () { return []; };
  // Niente messaggi del draft: si entra subito in partita
  if (typeof window.showDraftAtmosphere === "function") {
    window.showDraftAtmosphere = function (messaggio, poi) { if (poi) poi(); };
  }
  // Niente tessere evento sulla mappa: restano solo Portali e Circoli (oltre ad Altare, Templi e Montagne)
  var resta = function (tipo) { return tipo === "teletrasporto" || tipo === "circolo"; };
  var spiana = function (zone) {
    Object.keys(zone || {}).forEach(function (k) {
      if (!resta(zone[k].type)) { CELL_TYPE.set(k, "plain"); delete zone[k]; }
    });
    return zone;
  };
  if (typeof generateSpecialZones === "function") {
    var genera = generateSpecialZones;
    window.generateSpecialZones = function () { return spiana(genera.apply(this, arguments)); };
    var carica = GameState.fromSaveData;
    GameState.fromSaveData = function () {
      var g = carica.apply(this, arguments);
      spiana(g.specialZones);
      return g;
    };
  }
})();

// ===================== 2. Giri, Spirito del Tempio, mana, salvataggio e copia del log =====================
// v2.1: Spirito che cresce coi giri, mana al massimo 6, "Nasci nuovamente" e copia di tutto il log.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;
  var MANA_MASSIMO = 6;

  // ---------- Giri: quanti turni ha giocato chi ne ha giocati di più ----------
  var classeEntita = new GameState({ humanName: "x", numAI: 1, numFallenTemples: 0 }).entities[0].constructor;
  var inizia = classeEntita.prototype.startTurn;
  classeEntita.prototype.startTurn = function () {
    this.turni = (this.turni || 0) + 1;
    inizia.call(this);
    this.manaMax = Math.min(MANA_MASSIMO, this.manaMax);
    this.mana = this.manaMax;
  };
  Object.defineProperty(P, "giro", {
    configurable: true,
    get: function () { return Math.max.apply(null, [1].concat(this.entities.map(function (e) { return e.turni || 0; }))); }
  });

  // ---------- Spirito del Tempio: vita = giro, attacco = giro - 1, al massimo 6/6 ----------
  var nasce = P._spawnFreeToken;
  P._spawnFreeToken = function (entity) {
    FREE_TOKEN.atk = Math.min(6, this.giro - 1);
    FREE_TOKEN.hp = Math.min(6, this.giro);
    return nasce.call(this, entity);
  };
  var chiedi = window.onTempleSpiritPrompt;
  if (chiedi) window.onTempleSpiritPrompt = function (info) {
    info.newPow = FREE_TOKEN.atk + FREE_TOKEN.hp;
    return chiedi(info);
  };

  // ---------- Salvataggio ----------
  var salvaPartita = P.toSaveData;
  P.toSaveData = function () {
    var d = salvaPartita.call(this), g = this;
    d.entities.forEach(function (e, i) { e.turni = g.entities[i].turni || 0; });
    return d;
  };
  var caricaPartita = GameState.fromSaveData;
  GameState.fromSaveData = function (data) {
    var g = caricaPartita.call(GameState, data);
    g.entities.forEach(function (e, i) {
      e.turni = data.entities[i].turni || Math.ceil((data.turnNumber || 1) / 4);
      e.manaMax = Math.min(MANA_MASSIMO, e.manaMax);
      e.mana = Math.min(MANA_MASSIMO, e.mana);
    });
    return g;
  };

  // ---------- Tasto d'inizio ----------
  var nasci = document.getElementById("btn-start-draft");
  if (nasci) nasci.textContent = "Nasci nuovamente";

  // ---------- Tasto "Copia tutto il log" nelle impostazioni (ingranaggio) ----------
  var apri = window.openSettingsPanel;
  if (apri) window.openSettingsPanel = function () {
    apri();
    var p = document.getElementById("settings-panel");
    if (!p || document.getElementById("set-copia-log")) return;
    var b = document.createElement("button");
    b.className = "btn"; b.id = "set-copia-log";
    b.style.cssText = "width:100%;margin-top:12px;";
    b.textContent = "Copia tutto il log";
    b.onclick = function () { window.copiaLog(b); };
    p.insertBefore(b, document.getElementById("set-close"));
  };
})();

// Log completo della partita, da copiare e mandare in caso di bug.
// (Il gioco ne tiene solo una parte: qui resta tutto, su questo dispositivo, per l'ultima partita.)
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var CHIAVE = "bfp_log_completo", mem = null, attesa = null;

  function carica(id) {
    if (mem && mem.id === id) return mem;
    try {
      var s = JSON.parse(localStorage.getItem(CHIAVE));
      if (s && s.id === id) { mem = s; return mem; }
    } catch (e) { /* memoria del browser non disponibile */ }
    mem = { id: id, righe: null };
    return mem;
  }
  function salva() {
    attesa = null;
    try { localStorage.setItem(CHIAVE, JSON.stringify(mem)); } catch (e) { /* piena: resta in memoria */ }
  }

  var aggiungi = GameState.prototype.addLog;
  GameState.prototype.addLog = function (msg, important) {
    var m = carica(this.gameId);
    // Prima riga vista: si parte da quello che la partita ha già (partita ripresa)
    if (!m.righe) m.righe = this.log.map(function (l) { return l.msg; });
    if (typeof msg === "string" && msg.indexOf("riceve Spirito del Tempio (1/1)") >= 0)
      msg = msg.replace("(1/1)", "(" + FREE_TOKEN.atk + "/" + FREE_TOKEN.hp + ")");
    var r = aggiungi.call(this, msg, important);
    var ultima = this.log[this.log.length - 1];
    if (ultima) m.righe.push(ultima.msg);
    if (!attesa) attesa = setTimeout(salva, 1000);
    return r;
  };
  window.addEventListener("pagehide", function () { if (attesa) { clearTimeout(attesa); salva(); } });

  function rapporto(g) {
    var m = carica(g.gameId);
    var righe = m.righe || g.log.map(function (l) { return l.msg; });
    var testa = ["Battle for Penumbra " + window.PENUMBRA_VERSIONE + " — giro " + g.giro + ", turno " + g.turnNumber];
    g.entities.forEach(function (e) {
      testa.push(e.name + (e.isFallen ? " (Caduto)" : "") + " — mana " + e.mana + "/" + e.manaMax + " — " +
        (e.field.map(function (u) {
          return u.name + " " + ((u.atk || 0) + (u.permanentAtkBonus || 0)) + "/" + u.currentHp + " in " + u.q + "," + u.r +
            (e.artifactAttachedTo === u.instanceId ? " [Artefatto]" : "");
        }).join("; ") || "nessuna creatura"));
    });
    return testa.concat("", righe).join("\n");
  }

  window.copiaLog = function (tasto) {
    var g = window.game;
    if (!g) { tasto.textContent = "Nessuna partita in corso"; return; }
    var testo = rapporto(g);
    function fatto() { tasto.textContent = "Copiato ✓"; }
    function aMano() {
      var t = document.createElement("textarea");
      t.value = testo;
      t.style.cssText = "position:fixed;left:4%;top:10%;width:92%;height:70%;z-index:7000";
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      if (ok) { t.remove(); fatto(); }
      else { tasto.textContent = "Tieni premuto sul testo e copia"; t.onblur = function () { t.remove(); }; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(testo).then(fatto, aMano);
    else aMano();
  };
})();

// ===================== 3. Attacco e caselle inesplorate =====================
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

// ===================== 4. Mostrissimi ed evento sull'Altare =====================
// Mostrissimi: cinque carte, tre a caso nel mercato.
// Evento sull'Altare a fine turno: serve una propria creatura sull'Altare e i sacrifici scritti sulla carta
// (quella compresa). Si può sacrificare anche chi porta l'Artefatto: l'Artefatto torna in mano (costa 3 di più).
// Il Mostrissimo nasce sull'Altare o sul proprio Tempio. Stesse regole per giocatore e IA.
(function () {
  "use strict";
  if (typeof GameState === "undefined" || typeof MOSTRISSIMI === "undefined") return;
  var P = GameState.prototype;
  // Cinque Mostrissimi: costo in sacrifici da 1 a 5, con attacco e vita uguali al costo.
  // Il mercato ne mostra 3 a caso; quello evocato lascia il posto a uno degli altri.
  var CARTE = ["Scarabeo d'Ossa", "Sciacallo d'Ombra", "Coccodrillo del Nilo", "Sfinge di Pietra", "Colosso di Sabbia"].map(function (nome, i) {
    var n = i + 1;
    return { id: "ms_" + n, name: nome, type: "mostrissimo", color: "yellow", cost: 0, sacrifice: n, atk: n, hp: n, effectId: null,
      effect: "Come si evoca: finisci il turno con una tua creatura sull'Altare e accetta l'evento. Sacrifica " +
        (n === 1 ? "1 creatura (quella sull'Altare)" : n + " creature (quella sull'Altare compresa)") +
        ": nasce sull'Altare o sul tuo Tempio. Se sacrifichi chi porta l'Artefatto, la corona torna in mano e costa 3 mana in più." };
  });
  MOSTRISSIMI.splice.apply(MOSTRISSIMI, [0, MOSTRISSIMI.length].concat(CARTE));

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
    var posto = g.mostrissimiPool.indexOf(m);
    if (posto >= 0) g._refillMostrissimo(posto);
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
    if (m.sacrifice > 1) g.addLog("Evocazione " + m.name + ": tocca altre " + (m.sacrifice - 1) + " creature da sacrificare.");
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
    g.mostrissimiPool.slice().sort(function (a, b) { return b.sacrifice - a.sacrifice; }).some(function (m) {
      if (!possibile(e, m)) return false;
      var alt = sullAltare(e), art = e.artifactAttachedTo;
      // prima le più deboli; chi porta l'Artefatto solo se serve
      var altre = sue(e).filter(function (u) { return u !== alt; }).sort(function (a, b) {
        return (a.instanceId === art) - (b.instanceId === art) || (a.atk + a.currentHp) - (b.atk + b.currentHp);
      });
      var vittime = [alt].concat(altre.slice(0, m.sacrifice - 1));
      // i più piccoli solo se non perde creature più forti di quella che nasce
      if (m.sacrifice < 3 && vittime.some(function (u) { return u.atk + u.currentHp > m.atk + m.hp; })) return false;
      var corona = porta(e, vittime);
      // sacrifica la corona solo se poi può rimetterla
      if (corona && e.mana < nuovoCosto(e)) return false;
      var unit = nasce(g, e, m, vittime, [0, 0]);
      if (corona && carta(e)) { g.selectedCard = carta(e); g.attachMode = true; g.attachArtifactToUnit(unit.instanceId); }
      return true;
    });
  }
  function versoAltare(g, e) {
    var serve = Math.min.apply(null, g.mostrissimiPool.map(function (m) { return m.sacrifice; }).filter(function (n) { return n >= 3; }).concat(5));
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

  // Salvataggi vecchi: mercato nuovo e creature al massimo 6/6
  var carica = GameState.fromSaveData;
  GameState.fromSaveData = function (data) {
    var g = carica.apply(this, arguments);
    var valido = g.mostrissimiPool.length === 3 && g.mostrissimiPool.every(function (m) { return CARTE.some(function (c) { return c.id === m.id; }); });
    if (!valido) { g.mostrissimiPool = []; g._initMostrissimiPool(); }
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

// ===================== 5. Teletrasporto =====================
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

// ===================== 6. Tasto "Muovi" =====================
// Non si chiede di muovere una creatura che non può fare nulla (già mossa senza mana, o chiusa).
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;

  function ferma(g, u) {
    var e = g.currentEntity;
    if (!u || !e || !e.isHuman || u.ownerId !== e.id || u.isWithered) return "";
    var r = g.getReachableCells(u, e), bersagli = r.attackTargets || [];
    if (r.cells.size || bersagli.length || bersagli.size) return "";
    return u.movedThisTurn && e.mana <= 0
      ? "Non hai abbastanza mana: " + u.name + " si è già mossa."
      : "Non hai abbastanza spazio o mana per muovere " + u.name + ".";
  }

  var scegli = P.selectUnit;
  P.selectUnit = function (id) {
    var e = this.currentEntity;
    var u = e && e.field.find(function (x) { return x.instanceId === id; });
    var no = ferma(this, u);
    if (no) { this.selectedUnit = null; this.moveMode = false; this.addLog(no); return; }
    return scegli.apply(this, arguments);
  };

  // Il tasto "Muovi" nelle schede resta spento
  function spegni(u) {
    var g = window.game, no = g && u && ferma(g, u);
    if (!no) return;
    Array.prototype.forEach.call(document.querySelectorAll("button"), function (b) {
      if (b.textContent.trim() !== "Muovi") return;
      b.disabled = true; b.style.opacity = "0.5"; b.title = no;
    });
  }
  var scheda = window.showCardDetail;
  if (scheda) window.showCardDetail = function (card) {
    var r = scheda.apply(this, arguments);
    var g = window.game, e = g && g.currentEntity;
    if (e && card) spegni(e.field.find(function (x) { return x.instanceId === card.instanceId; }));
    return r;
  };
  var casella = window.onHexInspect;
  if (casella) window.onHexInspect = function (q, r, unit) {
    var res = casella.apply(this, arguments);
    spegni(unit);
    return res;
  };
})();

// ===================== 7. Avviso sull'Altare =====================
// Se finisci il turno sull'Altare con troppe poche creature, il gioco dice perché non chiede di evocare.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype, eventi = P._runEndTurnEvents;
  P._runEndTurnEvents = function (e) {
    var r = eventi.apply(this, arguments);
    if (r || !e || !e.isHuman || e.isFallen || this.phase !== "playing" || !this.mostrissimiPool.length) return r;
    var sue = e.field.filter(function (u) { return u.type === "mostro" || u.type === "mostrissimo" || u.id === "token_free"; });
    var servono = Math.min.apply(null, this.mostrissimiPool.map(function (m) { return m.sacrifice; }));
    if (sue.length >= servono || !sue.some(function (u) { return u.q === 0 && u.r === 0; })) return r;
    var testo = "Per evocare un Mostrissimo servono " + servono + " creature, compresa quella sull'Altare. Ne hai " + sue.length + ".";
    this.addLog("Non hai abbastanza creature per l'evento sull'Altare: " + testo, true);
    var o = document.createElement("div");
    o.id = "avviso-altare";
    o.style.cssText = "position:fixed;inset:0;z-index:6500;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;padding:20px";
    o.innerHTML = '<div style="max-width:380px;background:#1b1424;border:2px solid #9a7a2e;border-radius:14px;padding:18px;text-align:center;color:#eadfc0">' +
      '<div style="font-weight:800;font-size:1.15rem;color:#f2cf6b;margin-bottom:10px">Sull\'Altare</div><div style="line-height:1.5;margin-bottom:12px">' + testo +
      '</div><button type="button" class="btn" style="width:100%">Ho capito</button></div>';
    o.querySelector("button").onclick = function () { o.remove(); };
    var vecchio = document.getElementById("avviso-altare");
    if (vecchio) vecchio.remove();
    document.body.appendChild(o);
    return r;
  };
})();
