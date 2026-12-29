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
  var VERSIONE = "v064";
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

// Meno avvisi sopra la mappa: via le istruzioni e i turni degli altri (restano in Cronaca)
window.addEventListener("load", function () {
  var mostra = window.enqueueGamePopup;
  if (typeof mostra !== "function") return;
  window.enqueueGamePopup = function (message) {
    if (/Modalità |passo obbligatorio|--- Turno \d+: (IA-|Tempio Caduto)/.test(String(message))) return;
    return mostra.apply(this, arguments);
  };
});

// Schermo orizzontale basso: la conferma del movimento sta in fondo, su una riga
(function () {
  var s = document.createElement("style");
  s.textContent = "@media (orientation: landscape) {" +
    "html.mobile-on #move-path-panel { bottom: 4px !important; flex-direction: row !important; align-items: center; white-space: nowrap; padding: 6px 12px !important; }" +
    "html.mobile-on #move-path-panel > div:nth-child(2) { display: none; }" +
    "html.mobile-on #move-path-panel > div:last-child { flex-wrap: nowrap !important; }" +
    "html.mobile-on #move-path-panel .btn { padding: 6px 14px; margin: 0; }" +
    "}";
  document.head.appendChild(s);
})();

// Niente finestre sopra la mappa mentre serve guardarla: tutto sotto, nella zona libera
window.addEventListener("load", function () {
  // Le scoperte restano in Cronaca (gli eventi sono spenti)
  window.onDiscoveryPrompt = function () {};
  var p = document.querySelector("#teleport-step-modal p");
  if (p) p.innerHTML = "<strong>Teletrasporto:</strong> tocca una casella verde acqua per uscire.";
  var s = document.createElement("style");
  s.textContent =
    "#teleport-step-modal { background: transparent !important; align-items: flex-end !important; padding: 0 0 4px !important; }" +
    "#teleport-step-modal > div { border: 2px solid #64FFDA !important; border-image: none !important; border-radius: 10px !important; background: #14101c !important; padding: 8px 12px !important; box-shadow: none !important; }" +
    "#teleport-step-modal > div::before, #teleport-step-modal > div::after { display: none !important; }" +
    "#teleport-step-modal h2 { display: none; }" +
    "#teleport-step-modal p, #teleport-step-modal strong { color: #eadfc0 !important; font-size: 14px; text-align: center; }" +
    "#toast-layer { top: auto !important; bottom: 4px; width: 94vw; }" +
    "html:not(.mobile-on) #move-path-panel { bottom: 4px !important; }" +
    "@media (orientation: portrait) {" +
    "#teleport-step-modal { padding-bottom: 128px !important; }" +
    "#toast-layer { bottom: 108px; }" +
    "html.mobile-on #move-path-panel { bottom: 104px !important; padding: 8px 12px !important; gap: 6px !important; }" +
    "html.mobile-on #move-path-panel > div:nth-child(2) { display: none; }" +
    "html.mobile-on #move-path-panel .btn { padding: 6px 14px; margin: 0; }" +
    "}";
  document.head.appendChild(s);
});
