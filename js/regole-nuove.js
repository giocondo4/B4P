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
