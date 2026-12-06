// =====================================================
// GRAFICA – stemmi, montagne, pedine e pannelli
// Non modifica il motore di gioco: sostituisce solo il disegno.
// Per tornare al look precedente basta togliere i due tag
// (css/grafica.css e js/grafica.js) da index.html.
// =====================================================
(function () {
  "use strict";

  // ---- Libreria stemmi (i primi 4 sono quelli dei templi, gli altri 6 sono di riserva) ----
  var EMBLEMS = {
    cielo:   { name: "Cielo",   color: "#81D4FA", ops: [{ d: "M-10,6 A5,5 0 0 1 -9,-3 A7,7 0 0 1 4,-5 A5.5,5.5 0 0 1 9,6Z", f: 1 }] },
    luna:    { name: "Luna",    color: "#CE93D8", ops: [{ d: "M3,-11 A11,11 0 1 0 3,11 A13,13 0 0 1 3,-11Z", f: 1 }] },
    guerra:  { name: "Guerra",  color: "#EF9A9A", ops: [{ d: "M-9,-9 L9,9 M9,-9 L-9,9", s: 3.2 }, { d: "M-11,-3 L-3,-11 M11,-3 L3,-11", s: 2.4 }] },
    acqua:   { name: "Acqua",   color: "#80CBC4", ops: [{ d: "M0,-12 C7,-3 9,2 9,5 A9,9 0 0 1 -9,5 C-9,2 -7,-3 0,-12Z", f: 1 }] },
    fuoco:   { name: "Fuoco",   color: "#FF7043", ops: [{ d: "M1,-13 C3,-6 10,-3 9,4 A9,9 0 0 1 -9,4 C-9,-1 -5,-3 -4,-8 C-2,-5 -1,-8 1,-13Z", f: 1 }] },
    foresta: { name: "Foresta", color: "#81C784", ops: [{ d: "M0,-12 C11,-8 12,5 0,12 C-12,5 -11,-8 0,-12Z", f: 1 }, { d: "M0,-6 V10", s: 2, c: "#0D1B2A" }] },
    fulmine: { name: "Fulmine", color: "#FFF176", ops: [{ d: "M3,-13 L-8,2 L-1,2 L-3,13 L8,-3 L1,-3Z", f: 1 }] },
    sole:    { name: "Sole",    color: "#FFB74D", ops: [{ d: "M-5.5,0 a5.5,5.5 0 1 0 11,0 a5.5,5.5 0 1 0 -11,0Z", f: 1 }, { d: "M0,-12V-8M0,12V8M-12,0H-8M12,0H8M-8.5,-8.5L-6,-6M8.5,8.5L6,6M-8.5,8.5L-6,6M8.5,-8.5L6,-6", s: 2.2 }] },
    ombra:   { name: "Ombra",   color: "#9FA8DA", ops: [{ d: "M-12,0 Q0,-10 12,0 Q0,10 -12,0Z", s: 2.4 }, { d: "M-3.2,0 a3.2,3.2 0 1 0 6.4,0 a3.2,3.2 0 1 0 -6.4,0Z", f: 1 }] },
    terra:   { name: "Terra",   color: "#BCAAA4", ops: [{ d: "M-12,9 L-3,-6 L1,0 L5,-8 L12,9Z", f: 1 }] }
  };
  window.PENUMBRA_EMBLEMS = EMBLEMS;

  function templeOf(owner) {
    if (!owner || !owner.templeKey || typeof TEMPLES === "undefined") return null;
    return TEMPLES[owner.templeKey] || null;
  }
  function emblemIdOf(owner) {
    var t = templeOf(owner);
    return t && EMBLEMS[t.id] ? t.id : null;
  }
  function factionColor(owner) {
    if (owner && owner.isFallen) return "#78909C";
    var id = emblemIdOf(owner);
    if (id) return EMBLEMS[id].color;
    return owner && owner.isHuman ? "#FFD54F" : "#EF5350";
  }

  // ---- Disegno stemma su canvas ----
  function drawEmblem(ctx, id, cx, cy, size, color) {
    var e = EMBLEMS[id];
    if (!e) return;
    var k = size / 12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(k, k);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    e.ops.forEach(function (op) {
      var p = new Path2D(op.d);
      var col = color || e.color;
      if (op.f) { ctx.fillStyle = col; ctx.fill(p); }
      if (op.s) { ctx.strokeStyle = op.c || col; ctx.lineWidth = op.s; ctx.stroke(p); }
    });
    ctx.restore();
  }

  // ---- Stemma come SVG (per i pannelli HTML) ----
  function emblemSvg(id, px) {
    var e = EMBLEMS[id];
    if (!e) return "";
    var paths = e.ops.map(function (op) {
      var col = op.c || e.color;
      return '<path d="' + op.d + '"' + (op.f ? ' fill="' + col + '"' : ' fill="none"') + (op.s ? ' stroke="' + col + '" stroke-width="' + op.s + '" stroke-linecap="round"' : "") + "/>";
    }).join("");
    return '<svg class="emb" width="' + px + '" height="' + px + '" viewBox="-14 -14 28 28" aria-hidden="true">' +
      '<circle r="12.5" fill="#0D1B2A" stroke="' + e.color + '" stroke-width="1.6"/><g transform="scale(0.72)">' + paths + "</g></svg>";
  }

  // ---- Mappa: montagne, templi, pedine ----
  function hexVerts(cx, cy, s) {
    var v = [];
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 180 * (60 * i - 30);
      v.push([cx + s * Math.cos(a), cy + s * Math.sin(a)]);
    }
    return v;
  }
  function hexPath(ctx, v) {
    ctx.beginPath();
    ctx.moveTo(v[0][0], v[0][1]);
    for (var i = 1; i < 6; i++) ctx.lineTo(v[i][0], v[i][1]);
    ctx.closePath();
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawMountain(q, r) {
    var p = this.axialToPixel(q, r);
    var cx = p.x * this.scale + this.offsetX;
    var cy = p.y * this.scale + this.offsetY;
    var s = this.size * this.scale;
    var k = s / 28;
    var ctx = this.ctx;
    var v = hexVerts(cx, cy, s);

    ctx.save();
    hexPath(ctx, v);
    var g = ctx.createLinearGradient(cx, cy - s, cx, cy + s);
    g.addColorStop(0, "#8d6e63");
    g.addColorStop(1, "#4e342e");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();
    function poly(pts, col) {
      ctx.beginPath();
      ctx.moveTo(cx + pts[0][0] * k, cy + pts[0][1] * k);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(cx + pts[i][0] * k, cy + pts[i][1] * k);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    poly([[-16, 10], [-6, -12], [4, 10]], "#5d4037");
    poly([[-6, -12], [4, 10], [-6, 10]], "#3e2723");
    poly([[-2, 11], [9, -6], [18, 11]], "#795548");
    poly([[9, -6], [18, 11], [9, 11]], "#4e342e");
    poly([[-9, -5], [-6, -12], [-3, -5], [-6, -7]], "#efebe9");
    ctx.restore();

    hexPath(ctx, v);
    ctx.strokeStyle = "#3e2723";
    ctx.lineWidth = Math.max(1, 1.4 * this.scale);
    ctx.stroke();
  }

  function drawTempleEmblem(q, r, visible) {
    if (!visible || !this.game) return;
    var key = q + "," + r;
    var human = this.game.entities.find(function (e) { return e.isHuman; });
    var discovered = (this.game.flippedCells && this.game.flippedCells.has(key)) || (human && human.templeKey === key);
    if (!discovered) return;
    var t = (typeof TEMPLES !== "undefined") ? TEMPLES[key] : null;
    if (!t || !EMBLEMS[t.id]) return;
    var p = this.axialToPixel(q, r);
    var cx = p.x * this.scale + this.offsetX;
    var cy = p.y * this.scale + this.offsetY;
    var s = this.size * this.scale;
    var ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = "#0D1B2A";
    ctx.fill();
    ctx.strokeStyle = EMBLEMS[t.id].color;
    ctx.lineWidth = Math.max(2, 2.5 * this.scale);
    ctx.stroke();
    drawEmblem(ctx, t.id, cx, cy, s * 0.36);
  }

  function drawUnit(unit, owner) {
    var p = this.axialToPixel(unit.q, unit.r);
    var cx = p.x * this.scale + this.offsetX;
    var cy = p.y * this.scale + this.offsetY;
    var s = this.size * this.scale;
    var ctx = this.ctx;
    var w = s * 1.15;
    var h = s * 1.35;
    var left = cx - w / 2;
    var top = cy - h / 2;
    var isHumanOwner = owner && owner.isHuman;
    var isFallen = owner && owner.isFallen;
    var fc = factionColor(owner);
    var fill = isFallen ? "#37474F" : "#16273a";
    var rad = Math.max(4, 5 * this.scale);

    // Ombra
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(left + 2, top + 2, w, h);

    // Corpo carta (bordo = colore della fazione; alone chiaro per le unita' del giocatore)
    ctx.save();
    if (isHumanOwner && !isFallen) { ctx.shadowColor = "rgba(255,255,255,0.55)"; ctx.shadowBlur = 6; }
    roundRectPath(ctx, left, top, w, h, rad);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
    roundRectPath(ctx, left, top, w, h, rad);
    ctx.strokeStyle = fc;
    ctx.lineWidth = Math.max(2, 2.4 * this.scale);
    ctx.stroke();

    // Striscia colore della creatura in alto
    var col = "#90A4AE";
    if (unit.color === "white") col = "#ECEFF1";
    else if (unit.color === "red") col = "#EF5350";
    else if (unit.color === "black") col = "#7E57C2";
    else if (unit.color === "blue") col = "#42A5F5";
    else if (unit.color === "green") col = "#66BB6A";
    else if (unit.color === "yellow") col = "#FFD54F";
    ctx.fillStyle = col;
    ctx.fillRect(left + 2, top + 2, w - 4, h * 0.18);

    // Stemma del proprietario
    var eid = emblemIdOf(owner);
    var ey = top + h * 0.47;
    if (eid) {
      ctx.beginPath();
      ctx.arc(cx, ey, s * 0.31, 0, Math.PI * 2);
      ctx.fillStyle = "#0D1B2A";
      ctx.fill();
      ctx.strokeStyle = fc;
      ctx.lineWidth = Math.max(1.2, 1.5 * this.scale);
      ctx.stroke();
      drawEmblem(ctx, eid, cx, ey, s * 0.22, isFallen ? "#90A4AE" : null);
    }

    // ATK (pillola oro, sinistra) e PV (pillola rossa, destra)
    var atk = (unit.atk || 0) + (unit.permanentAtkBonus || 0);
    var hp = unit.currentHp !== undefined ? unit.currentHp : (unit.hp || 0);
    var pw = Math.max(15, 0.52 * s);
    var ph = Math.max(12, 0.36 * s);
    var py = top + h - ph - 2;
    roundRectPath(ctx, left + 2, py, pw, ph, ph / 2);
    ctx.fillStyle = "#FFD54F";
    ctx.fill();
    roundRectPath(ctx, left + w - 2 - pw, py, pw, ph, ph / 2);
    ctx.fillStyle = "#EF5350";
    ctx.fill();
    ctx.font = "bold " + Math.max(9, 0.3 * s) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1A1200";
    ctx.fillText(String(atk), left + 2 + pw / 2, py + ph / 2 + 0.5);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(String(hp), left + w - 2 - pw / 2, py + ph / 2 + 0.5);

    // Scudi
    var pad = Math.max(4, 5 * this.scale);
    if (unit.shields > 0) {
      ctx.fillStyle = "#42A5F5";
      ctx.beginPath();
      ctx.arc(left + w - pad, top + h * 0.28, Math.max(7, 8 * this.scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold " + Math.max(8, 9 * this.scale) + "px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(unit.shields), left + w - pad, top + h * 0.28);
    }

    // Avvizzita
    if (unit.isWithered) {
      ctx.fillStyle = "rgba(255,138,101,0.35)";
      ctx.fillRect(left, top, w, h);
      ctx.fillStyle = "#FFCCBC";
      ctx.font = "bold " + Math.max(9, 10 * this.scale) + "px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Z", cx, cy);
    }

    // Artefatto
    if (owner.artifactAttachedTo === unit.instanceId || unit.hasArtifact) {
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(left - 1, top - 1, w + 2, h + 2);
      ctx.font = Math.max(12, 14 * this.scale) + "px \"Segoe UI Emoji\",Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("\uD83D\uDC51", cx, top - 1);
    }
  }

  function patchMap() {
    var MR = window.MapRenderer;
    if (!MR || MR.__graficaPatched) return;
    MR.__graficaPatched = true;
    var origHex = MR._drawHex;
    MR._drawHex = function (q, r, type, visible) {
      if (type === "mountain") { drawMountain.call(this, q, r); return; }
      origHex.call(this, q, r, type, visible);
      if (type === "temple") drawTempleEmblem.call(this, q, r, visible);
    };
    MR._drawUnit = drawUnit;
  }
  patchMap();

  // ---- Pannelli HTML: stemmi nel pannello Entità, tipo/colore sulle carte, tipo di riga nel log ----
  var ICON_TO_ID = [["\u2601", "cielo"], ["\uD83C\uDF19", "luna"], ["\u2694", "guerra"], ["\uD83D\uDCA7", "acqua"]];

  function decorateEntities(root) {
    root.querySelectorAll(".entity-name").forEach(function (el) {
      if (el.getAttribute("data-g")) return;
      el.setAttribute("data-g", "1");
      var node = el.firstChild;
      if (!node || node.nodeType !== 3) return;
      var txt = node.nodeValue;
      var id = null;
      for (var i = 0; i < ICON_TO_ID.length; i++) { if (txt.indexOf(ICON_TO_ID[i][0]) >= 0) { id = ICON_TO_ID[i][1]; break; } }
      node.nodeValue = txt.replace(/^[^A-Za-z0-9\u00C0-\u017F]+/, "");
      if (id) {
        var span = document.createElement("span");
        span.innerHTML = emblemSvg(id, 26);
        el.insertBefore(span.firstChild, node);
      }
    });
    root.querySelectorAll(".entity-stats").forEach(function (el) {
      if (el.getAttribute("data-g")) return;
      el.setAttribute("data-g", "1");
      var m = /(\d+)\s*\/\s*(\d+)/.exec(el.textContent || "");
      if (!m || !Number(m[2])) return;
      var bar = document.createElement("div");
      bar.className = "entity-bar";
      bar.innerHTML = '<i style="width:' + Math.min(100, Math.round(100 * m[1] / m[2])) + '%"></i>';
      el.parentNode.insertBefore(bar, el.nextSibling);
    });
  }

  function decorateCards(root, forceType) {
    root.querySelectorAll(".hand-card").forEach(function (el) {
      if (el.getAttribute("data-g") || el.classList.contains("hand-card-artifact")) return;
      el.setAttribute("data-g", "1");
      var meta = el.children[1];
      var type = forceType || ((meta && meta.textContent) ? meta.textContent.split("\u2022")[0].trim().toLowerCase() : "");
      if (type) el.setAttribute("data-type", type);
    });
  }

  function decorateLog(root) {
    root.querySelectorAll(".log-entry").forEach(function (el) {
      if (el.getAttribute("data-k")) return;
      var t = el.textContent || "";
      var k = "x";
      if (/danno|colpi|ferit|distrutt|muor|morto|sconfitt|uccis/i.test(t)) k = "dmg";
      else if (/mana/i.test(t)) k = "mana";
      else if (/scopert|evento|mercato|villaggio|santuario|rovine|statua|colosseo|circolo|jungla|cimitero|\[/i.test(t)) k = "evt";
      el.setAttribute("data-k", k);
    });
  }

  function watch(id, fn) {
    var el = document.getElementById(id);
    if (!el || typeof MutationObserver === "undefined") return;
    var mo = new MutationObserver(function () {
      try { fn(el); } catch (e) {}
      mo.takeRecords();
    });
    mo.observe(el, { childList: true, subtree: true });
    try { fn(el); } catch (e) {}
  }

  function initPanels() {
    watch("entities-panel", decorateEntities);
    watch("game-hand", function (el) { decorateCards(el, null); });
    watch("mostrissimi-panel", function (el) { decorateCards(el, "mostrissimo"); });
    watch("game-log", decorateLog);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initPanels);
  else initPanels();
})();
