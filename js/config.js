// =====================================================
// CONFIG SUPABASE – Battle for Penumbra
// =====================================================
window.PENUMBRA_CONFIG = {
  SUPABASE_URL: "https://hvkrelczhrntnvxksiee.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_UHE5aYyEubz-opjNI0MOHQ_AX8qQseh",
  EMAIL_DOMAIN: "test.local",
  MIN_PASSWORD_LEN: 6
};

// Versione del gioco (mostrata in alto e nella cronaca)
window.PENUMBRA_VERSIONE = "v2.4.0";

// Moduli caricati dopo il motore
window.addEventListener("DOMContentLoaded", function () {
  ["js/danni.js", "js/ia.js", "js/effetti.js", "js/codex.js", "js/regole-spente.js", "js/esplorazione.js", "js/interfaccia.js", "js/regole-nuove.js", "js/attacco.js", "js/mostrissimi.js", "js/teletrasporto.js", "js/muovi.js", "js/avviso-altare.js"].forEach(function (src) {
    var s = document.createElement("script");
    s.src = src;
    s.async = false; // si caricano nell'ordine dell'elenco
    document.body.appendChild(s);
  });
});
