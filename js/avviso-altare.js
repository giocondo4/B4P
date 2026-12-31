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
