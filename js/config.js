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
  ["js/danni.js", "js/ia.js", "js/effetti.js", "js/codex.js"].forEach(function (src) {
    var s = document.createElement("script");
    s.src = src;
    document.body.appendChild(s);
  });
});

// Numero di versione mostrato in alto (app.js resta alla 051)
window.addEventListener("load", function () {
  var v = document.getElementById("app-version");
  if (v) v.textContent = "v053";
});
