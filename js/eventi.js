// Eventi delle caselle: neutro, bonus (+1 attacco o +1 vita), sfida.
// Si vedono stando accanto; le caselle esplorate restano scoperte. Scattano a fine turno, una volta sola.
(function () {
  "use strict";
  if (typeof GameState === "undefined") return;
  var P = GameState.prototype;
  var su = function (v) { return Math.min(6, v); };

  // ELENCO DI TUTTI GLI EVENTI. Da qui nascono mappa, pagina del Codex e scelta dell'IA:
  // per aggiungerne uno basta una voce qui. "applica" cambia la creatura e dice cosa è successo;
  // l'IA la prova su una copia per capire se conviene.
  var CATALOGO = [
    { id: "n", nome: "Neutro", peso: 60, colore: "#757575", simbolo: "", testo: "Non succede nulla." },
    { id: "a", nome: "Bonus attacco", peso: 15, colore: "#2e7d32", simbolo: "⚔", testo: "+1 attacco (massimo 6).",
      applica: function (u) { u.atk = su((u.atk || 0) + 1); return "Bonus: " + u.name + " ha " + u.atk + " attacco."; } },
    { id: "v", nome: "Bonus vita", peso: 15, colore: "#2e7d32", simbolo: "♥", testo: "+1 vita (massimo 6).",
      applica: function (u) { u.hp = su((u.hp || 0) + 1); u.currentHp = su(u.currentHp + 1); return "Bonus: " + u.name + " ha " + u.currentHp + " vita."; } },
    { id: "s", nome: "Sfida", peso: 10, colore: "#c62828", simbolo: "", forza: [4, 10],
      testo: "Ha una forza da 4 a 10. Se attacco + vita la raggiungono: +2 attacco e +2 vita (massimo 6). Altrimenti perdi 1 vita.",
      applica: function (u, f) {
        if ((u.atk || 0) + u.currentHp >= f) {
          u.atk = su((u.atk || 0) + 2); u.hp = su((u.hp || 0) + 2); u.currentHp = su(u.currentHp + 2);
          return "Sfida " + f + " superata: " + u.name + " diventa " + u.atk + "/" + u.currentHp + ".";
        }
        u.currentHp -= 1;
        return "Sfida " + f + " fallita: " + u.name + " perde 1 vita" + (u.currentHp <= 0 ? " e muore." : ".");
      } }
  ];
  // In mappa: la lettera dell'evento, oppure un numero (la forza di una sfida)
  var voce = function (t) {
    var id = typeof t === "number" ? "s" : t;
    return CATALOGO.find(function (v) { return v.id === id; }) || CATALOGO[0];
  };

  function eventi(g) {
    if (g.eventi) return g.eventi;
    g.eventi = {};
    var totale = CATALOGO.reduce(function (s, v) { return s + v.peso; }, 0);
    CELL_TYPE.forEach(function (tipo, k) {
      if (tipo !== "plain" || k === "0,0") return;
      var x = Math.random() * totale, v = CATALOGO.find(function (c) { return (x -= c.peso) < 0; }) || CATALOGO[0];
      g.eventi[k] = v.forza ? v.forza[0] + Math.floor(Math.random() * (v.forza[1] - v.forza[0] + 1)) : v.id;
    });
    return g.eventi;
  }

  function scatta(g, e) {
    var ev = eventi(g), notizie = [];
    e.field.slice().forEach(function (u) {
      var k = u.q + "," + u.r, t = ev[k], v = t && voce(t);
      if (!v || !v.applica) return;
      ev[k] = "n";
      var testo = v.applica(u, t);
      if (u.currentHp <= 0) g._destroyUnit(u);
      g.addLog(e.name + " — " + testo);
      notizie.push(testo);
    });
    if (e.isHuman && notizie.length) avviso(notizie.join("<br>"));
  }

  // Quanto conviene all'IA finire in una casella. Conosce solo gli eventi che ha accanto o che ha esplorato.
  P.valoreEvento = function (e, u, q, r) {
    var k = q + "," + r, t = eventi(this)[k], v = t && voce(t);
    if (!v || !v.applica) return 0;
    if (!(e.scoperte && e.scoperte.has(k)) && !e.field.some(function (x) { return hexDistance(x.q, x.r, q, r) <= 1; })) return 0;
    var c = Object.assign({}, u);
    v.applica(c, t);
    var porta = e.artifactAttachedTo === u.instanceId;
    if (c.currentHp <= 0) return porta ? -140 : -30 - 4 * ((u.atk || 0) + u.currentHp);
    return ((c.atk || 0) - (u.atk || 0)) * 5 + (c.currentHp - u.currentHp) * (porta ? 8 : 5);
  };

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

  // ---------- Pagina del Codex con tutti gli eventi ----------
  function tastoEventi() {
    var box = document.getElementById("codex");
    if (!box || document.getElementById("cx-eventi")) return;
    var b = document.createElement("button");
    b.type = "button"; b.id = "cx-eventi"; b.className = "btn"; b.textContent = "Eventi";
    b.onclick = function () {
      var totale = CATALOGO.reduce(function (s, v) { return s + v.peso; }, 0);
      box.querySelector(".cx-pagina").innerHTML = "<h4>Eventi delle caselle</h4><p>Li vedi dalle caselle accanto; scattano a fine turno, una volta sola.</p>" +
        CATALOGO.map(function (v) {
          return '<h4><span style="color:' + v.colore + '">●</span> ' + v.nome + " " + v.simbolo + "</h4><p>" + v.testo +
            " <i>(" + Math.round(100 * v.peso / totale) + " caselle su 100)</i></p>";
        }).join("");
    };
    box.querySelector(".cx-testa").insertBefore(b, box.querySelector(".cx-chiudi"));
  }
  if (typeof document.addEventListener === "function") ["click", "keydown"].forEach(function (n) {
    document.addEventListener(n, function () { setTimeout(tastoEventi, 0); });
  });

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
      var t = ev[k], v = voce(t), raggio = m.size * m.scale * 0.62;
      ctx.beginPath();
      ctx.arc(x, y, raggio, 0, Math.PI * 2);
      ctx.fillStyle = v.colore;
      ctx.fill();
      if (!v.applica) return;
      ctx.fillStyle = "#fff";
      ctx.font = "bold " + Math.round(raggio * 1.35) + "px Arial";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(typeof t === "number" ? String(t) : v.simbolo, x, y);
    });
    return r;
  };
})();
