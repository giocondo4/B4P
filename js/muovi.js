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
