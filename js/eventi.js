// Eventi delle caselle: neutro, bonus (+1 attacco o +1 vita), sfida.
// Si vedono stando accanto; le caselle esplorate restano scoperte. Scattano a fine turno, una volta sola.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;
  var su = function (v) { return Math.min(6, v); };

  // "n" neutro, "a" bonus attacco, "v" bonus vita, numero = forza della sfida
  function eventi(g) {
    if (g.eventi) return g.eventi;
    g.eventi = {};
    CELL_TYPE.forEach(function (tipo, k) {
      if (tipo !== "plain" || k === "0,0") return;
      var x = Math.random();
      g.eventi[k] = x < 0.6 ? "n" : x < 0.75 ? "a" : x < 0.9 ? "v" : 4 + Math.floor(Math.random() * 7);
    });
    return g.eventi;
  }

  function scatta(g, e) {
    var ev = eventi(g), notizie = [];
    e.field.slice().forEach(function (u) {
      var k = u.q + "," + u.r, t = ev[k];
      if (!t || t === "n") return;
      ev[k] = "n";
      var testo;
      if (t === "a") { u.atk = su((u.atk || 0) + 1); testo = "Bonus: " + u.name + " ha " + u.atk + " attacco."; }
      else if (t === "v") { u.hp = su((u.hp || 0) + 1); u.currentHp = su(u.currentHp + 1); testo = "Bonus: " + u.name + " ha " + u.currentHp + " vita."; }
      else if ((u.atk || 0) + u.currentHp >= t) {
        u.atk = su((u.atk || 0) + 2); u.hp = su((u.hp || 0) + 2); u.currentHp = su(u.currentHp + 2);
        testo = "Sfida " + t + " superata: " + u.name + " diventa " + u.atk + "/" + u.currentHp + ".";
      } else {
        u.currentHp -= 1;
        testo = "Sfida " + t + " fallita: " + u.name + " perde 1 vita" + (u.currentHp <= 0 ? " e muore." : ".");
        if (u.currentHp <= 0) g._destroyUnit(u);
      }
      g.addLog(e.name + " — " + testo);
      notizie.push(testo);
    });
    if (e.isHuman && notizie.length) avviso(notizie.join("<br>"));
  }

  function avviso(testo) {
    if (!document.body) return;
    var o = document.createElement("div");
    o.style.cssText = "position:fixed;inset:0;z-index:6400;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:20px";
    o.innerHTML = '<div style="max-width:380px;background:#1b1424;border:2px solid #9a7a2e;border-radius:14px;padding:18px;text-align:center;color:#eadfc0;line-height:1.6">' +
      testo + '<button type="button" class="btn" style="width:100%;margin-top:12px">Ho capito</button></div>';
    o.querySelector("button").onclick = function () { o.remove(); };
    document.body.appendChild(o);
  }

  var fine = P.endTurn;
  P.endTurn = function () {
    var e = this.currentEntity;
    if (e && !e.isFallen && this.phase === "playing" && !this.evAltare && !this.pendingTempleSpirit) scatta(this, e);
    return fine.apply(this, arguments);
  };

  var salva = P.toSaveData;
  P.toSaveData = function () {
    var d = salva.apply(this, arguments);
    d.eventi = eventi(this);
    return d;
  };
  var carica = GameState.fromSaveData;
  GameState.fromSaveData = function (data) {
    var g = carica.apply(this, arguments);
    g.eventi = data.eventi || null;
    return g;
  };

  // ---------- Mappa: simboli e legenda ----------
  if (typeof MapRenderer === "undefined") return;
  function legenda(m) {
    var box = m.canvas && m.canvas.parentElement;
    if (!box || document.getElementById("legenda-eventi")) return;
    if (getComputedStyle(box).position === "static") box.style.position = "relative";
    var d = document.createElement("div");
    d.id = "legenda-eventi";
    d.style.cssText = "position:absolute;left:6px;top:6px;z-index:2;pointer-events:none;background:rgba(10,8,14,0.85);border:1px solid #9a7a2e;border-radius:8px;padding:4px 8px;font:11px/1.5 Inter,sans-serif;color:#eadfc0";
    d.innerHTML = '<span style="color:#9e9e9e">●</span> neutro<br><span style="color:#43a047">●</span> bonus ⚔ o ♥<br><span style="color:#e53935">●</span> sfida (forza)';
    box.appendChild(d);
  }
  var disegna = MapRenderer.render;
  MapRenderer.render = function () {
    var r = disegna.apply(this, arguments), m = this, g = m.game, ctx = m.ctx;
    var io = g && g.entities.find(function (e) { return e.isHuman; });
    if (!io || !ctx) return r;
    legenda(m);
    var ev = eventi(g);
    Object.keys(ev).forEach(function (k) {
      var p = k.split(",").map(Number), q = p[0], riga = p[1];
      var accanto = io.field.some(function (u) { return hexDistance(u.q, u.r, q, riga) === 1; });
      if (!accanto && !(io.scoperte && io.scoperte.has(k))) return;
      if (!g.isVisibleTo(io, q, riga) || g.getUnitAt(q, riga)) return;
      var c = m.axialToPixel(q, riga), x = c.x * m.scale + m.offsetX, y = c.y * m.scale + m.offsetY;
      var t = ev[k], raggio = m.size * m.scale * 0.62;
      ctx.beginPath();
      ctx.arc(x, y, raggio, 0, Math.PI * 2);
      ctx.fillStyle = t === "n" ? "#757575" : t === "a" || t === "v" ? "#2e7d32" : "#c62828";
      ctx.fill();
      if (t === "n") return;
      ctx.fillStyle = "#fff";
      ctx.font = "bold " + Math.round(raggio * 1.35) + "px Arial";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(t === "a" ? "⚔" : t === "v" ? "♥" : String(t), x, y);
    });
    return r;
  };
})();
