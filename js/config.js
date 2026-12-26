// =====================================================
// CONFIG SUPABASE – Battle for Penumbra
// =====================================================
window.PENUMBRA_CONFIG = {
  SUPABASE_URL: "https://hvkrelczhrntnvxksiee.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_UHE5aYyEubz-opjNI0MOHQ_AX8qQseh",
  EMAIL_DOMAIN: "test.local",
  MIN_PASSWORD_LEN: 6
};

// Carica animazioni, suoni e Codex dopo gli altri script
window.addEventListener("DOMContentLoaded", function () {
  ["js/effetti.js", "js/codex.js"].forEach(function (src) {
    var s = document.createElement("script");
    s.src = src;
    document.body.appendChild(s);
  });
});
