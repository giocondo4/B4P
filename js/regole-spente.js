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
