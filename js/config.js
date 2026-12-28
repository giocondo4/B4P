// =====================================================
// CONFIG SUPABASE – Battle for Penumbra
// =====================================================
window.PENUMBRA_CONFIG = {
  SUPABASE_URL: "https://hvkrelczhrntnvxksiee.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_UHE5aYyEubz-opjNI0MOHQ_AX8qQseh",
  EMAIL_DOMAIN: "test.local",
  MIN_PASSWORD_LEN: 6
};

// Carica correzione IA, animazioni, suoni e Codex dopo gli altri script
window.addEventListener("DOMContentLoaded", function () {
  ["js/danni.js", "js/ia.js", "js/effetti.js", "js/codex.js", "js/prova.js", "js/esplorazione.js"].forEach(function (src) {
    var s = document.createElement("script");
    s.src = src;
    document.body.appendChild(s);
  });
});

// Numero di versione: in alto e nei messaggi della cronaca (app.js resta alla 051)
window.addEventListener("load", function () {
  var VERSIONE = "v062";
  var v = document.getElementById("app-version");
  if (v) v.textContent = VERSIONE;
  if (typeof GameState === "undefined") return;
  var addLog = GameState.prototype.addLog;
  GameState.prototype.addLog = function (msg, important) {
    return addLog.call(this, String(msg).replace("(v051)", "(" + VERSIONE + ")"), important);
  };
});

// Telefono in verticale: la riga delle carte ha altezza fissa e "Annulla" galleggia, così la mappa non cambia misura
(function () {
  var s = document.createElement("style");
  s.textContent = "@media (orientation: portrait) {" +
    "html.mobile-on #game-hand { height: 126px; box-sizing: border-box; }" +
    "html.mobile-on #game-bottombar { position: relative; }" +
    "html.mobile-on #btn-cancel-action { position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); z-index: 5; white-space: nowrap; background: #1b1622; }" +
    "}";
  document.head.appendChild(s);
})();
