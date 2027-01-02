// Un solo aspetto per le finestre: gli avvisi passano dalla finestra del gioco (con "Auto-ho-capito"),
// le scelte sull'Altare hanno lo stesso papiro con bende delle altre scelte.
(function () {
  "use strict";
  var b = "html #evento-altare > div";
  var s = document.createElement("style");
  s.textContent =
    b + "{border:16px solid transparent !important;border-radius:34px !important;color:#3b2a12 !important;padding:24px 22px 20px !important;font-family:Inter,sans-serif;" +
    "background:linear-gradient(#ecdcaa,#d3bd7e) padding-box,repeating-linear-gradient(28deg,transparent 0 17px,rgba(74,56,30,.6) 17px 19px,rgba(255,250,230,.55) 19px 22px,transparent 22px 41px) border-box," +
    "repeating-linear-gradient(-42deg,#e8dfc4 0 11px,#a8976f 11px 13px,#d5c7a0 13px 24px,#796845 24px 26px) border-box !important;" +
    "box-shadow:0 0 0 2px #4a381e,0 14px 34px rgba(0,0,0,.75),inset 0 0 26px rgba(90,60,20,.35) !important}" +
    b + " > div:first-child{font:800 1.3rem Cinzel,serif !important;color:#3b2a12 !important;letter-spacing:.06em}" +
    b + " > div:first-child::before{content:'\\2625';display:block;font-size:2rem;line-height:1;color:#8a6a2a}" +
    b + " b{color:#8a1010 !important}" +
    "#action-popup-overlay{font-family:Inter,sans-serif !important}";
  document.head.appendChild(s);

  // Finestre con il solo "Ho capito": diventano avvisi normali del gioco
  new MutationObserver(function (cambi) {
    cambi.forEach(function (c) {
      c.addedNodes.forEach(function (o) {
        if (o.id !== "evento-altare" && o.id !== "avviso-altare") return;
        var tasti = o.querySelectorAll("button");
        if (tasti.length !== 1 || tasti[0].textContent.trim() !== "Ho capito" || !window.enqueueGamePopup) return;
        var parti = Array.prototype.filter.call(o.firstElementChild.children, function (x) { return x.tagName !== "BUTTON"; });
        o.remove();
        window.enqueueGamePopup(parti.map(function (x) { return x.innerHTML; }).join("<br><br>"));
      });
    });
  }).observe(document.body, { childList: true });
})();
