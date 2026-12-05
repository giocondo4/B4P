// =====================================================
// EGITTO – layout a 4 zone, zoom 100%-500%, minimappa, log a scomparsa
// Non modifica il motore di gioco. Per tornare al look precedente basta
// togliere css/egitto.css e js/egitto.js da index.html.
// =====================================================
(function () {
  "use strict";
  var MR = window.MapRenderer;
  var EM = window.PENUMBRA_EMBLEMS || {};
  var EXT_W = 536, EXT_H = 564;            // ingombro reale della mappa (px a size 28, scala 1)
  var mqDesktop = window.matchMedia("(min-width: 901px)");

  // ---- Palette della mappa (ricolorazione tramite proxy del contesto canvas) ----
  var PAL = {
    "#0D1B2A": "#07050A", "#05070A": "#0B0A10", "#0A0E14": "#1A1722",
    "#4A6741": "#3A3326", "#6B8F71": "#6B5D3A", "#7CB342": "#8C7A47", "#558B2F": "#6E5F35",
    "#5C6BC0": "#14101A", "#3949AB": "#9A7A2E", "#33691E": "#2F4A22"
  };
  function paletteProxy(real) {
    return new Proxy(real, {
      set: function (t, k, v) {
        if ((k === "fillStyle" || k === "strokeStyle") && typeof v === "string") {
          var m = PAL[v.toUpperCase()];
          if (m) v = m;
        }
        t[k] = v;
        return true;
      },
      get: function (t, k) {
        var v = t[k];
        return typeof v === "function" ? v.bind(t) : v;
      }
    });
  }

  // ---- Inquadratura, zoom e spostamento ----
  function clampPan() {
    if (!this.canvas || !this.fitScale) return;
    var rect = this.canvas.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    this.scale = Math.min(Math.max(this.scale, this.fitScale), this.fitScale * 5);
    var hw = EXT_W / 2 * this.scale, hh = EXT_H / 2 * this.scale;
    if (hw * 2 <= w) this.offsetX = w / 2; else this.offsetX = Math.min(hw, Math.max(w - hw, this.offsetX));
    if (hh * 2 <= h) this.offsetY = h / 2; else this.offsetY = Math.min(hh, Math.max(h - hh, this.offsetY));
  }
  function zoomPercent() { return MR.fitScale ? Math.round(100 * MR.scale / MR.fitScale) : 100; }
  function zoomAt(clientX, clientY, factor) {
    if (!MR.canvas || !MR.fitScale) return;
    var rect = MR.canvas.getBoundingClientRect();
    var mx = clientX - rect.left, my = clientY - rect.top;
    var ns = Math.min(Math.max(MR.scale * factor, MR.fitScale), MR.fitScale * 5);
    var k = ns / MR.scale;
    MR.offsetX = mx - (mx - MR.offsetX) * k;
    MR.offsetY = my - (my - MR.offsetY) * k;
    MR.scale = ns;
    MR.render();
  }
  function zoomCenter(factor) {
    var r = MR.canvas.getBoundingClientRect();
    zoomAt(r.left + r.width / 2, r.top + r.height / 2, factor);
  }

  MR.center = function () {
    this.resizeCanvas();
    var rect = this.canvas.getBoundingClientRect();
    this.size = 28;
    this.fitScale = Math.max(0.2, Math.min(rect.width * 0.97 / EXT_W, rect.height * 0.97 / EXT_H));
    this.scale = this.fitScale;
    this.offsetX = rect.width / 2;
    this.offsetY = rect.height / 2;
  };

  var origRender = MR.render;
  MR.render = function () {
    if (!this.canvas || !this.ctx) return origRender.call(this);
    clampPan.call(this);
    var real = this.ctx;
    this.ctx = paletteProxy(real);
    try { origRender.call(this); } finally { this.ctx = real; }
    updateZoomUi();
    drawMini();
  };

  // ---- Interfaccia zoom + minimappa + pozzo ----
  function buildMapUi() {
    var panel = document.getElementById("panel-map");
    if (!panel || document.getElementById("zoom-ui")) return;
    var ui = document.createElement("div");
    ui.id = "zoom-ui";
    ui.innerHTML = '<button type="button" id="zoom-in" aria-label="Avvicina">+</button>' +
      '<input id="zoom-range" type="range" min="100" max="500" step="5" value="100" aria-label="Zoom">' +
      '<button type="button" id="zoom-out" aria-label="Allontana">\u2212</button><span id="zoom-label">100%</span>';
    panel.appendChild(ui);
    var mini = document.createElement("canvas");
    mini.id = "minimap"; mini.width = 132; mini.height = 138;
    panel.appendChild(mini);
    var pool = document.createElement("button");
    pool.id = "pool-toggle"; pool.type = "button"; pool.className = "btn"; pool.textContent = "Mostrissimi";
    panel.appendChild(pool);
    document.getElementById("zoom-in").addEventListener("click", function () { zoomCenter(1.25); });
    document.getElementById("zoom-out").addEventListener("click", function () { zoomCenter(1 / 1.25); });
    document.getElementById("zoom-range").addEventListener("input", function (e) {
      var target = Number(e.target.value) / 100;
      zoomCenter(target / (MR.scale / MR.fitScale));
    });
    pool.addEventListener("click", function () {
      document.getElementById("screen-game").classList.toggle("pool-open");
    });
    // rotella: zoom verso il puntatore (intercetta prima del gestore originale)
    panel.addEventListener("wheel", function (e) {
      if (e.target !== MR.canvas) return;
      e.preventDefault();
      e.stopPropagation();
      zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1 / 1.18 : 1.18);
    }, { capture: true, passive: false });
    // tocco: pizzico per lo zoom, un dito per spostare
    var tState = null;
    panel.addEventListener("touchstart", function (e) {
      if (e.target !== MR.canvas) return;
      if (e.touches.length === 2) tState = { d: dist(e.touches), mode: "pinch" };
      else if (e.touches.length === 1) tState = { x: e.touches[0].clientX, y: e.touches[0].clientY, mode: "pan", moved: false };
    }, { passive: true });
    panel.addEventListener("touchmove", function (e) {
      if (!tState || e.target !== MR.canvas) return;
      if (tState.mode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        var d = dist(e.touches);
        var mx = (e.touches[0].clientX + e.touches[1].clientX) / 2, my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        zoomAt(mx, my, d / tState.d);
        tState.d = d;
      } else if (tState.mode === "pan" && e.touches.length === 1 && zoomPercent() > 101) {
        var dx = e.touches[0].clientX - tState.x, dy = e.touches[0].clientY - tState.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) { tState.moved = true; MR._dragMoved = true; }
        if (tState.moved) {
          e.preventDefault();
          MR.offsetX += dx; MR.offsetY += dy;
          tState.x = e.touches[0].clientX; tState.y = e.touches[0].clientY;
          MR.render();
        }
      }
    }, { passive: false });
    panel.addEventListener("touchend", function () { tState = null; }, { passive: true });
  }
  function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy) || 1; }
  function updateZoomUi() {
    var z = zoomPercent();
    var lab = document.getElementById("zoom-label"), rng = document.getElementById("zoom-range");
    if (lab) lab.textContent = z + "%";
    if (rng && Number(rng.value) !== z) rng.value = z;
  }
  function drawMini() {
    var mc = document.getElementById("minimap");
    if (!mc || !MR.game || typeof CELL_TYPE === "undefined") return;
    var zoom = zoomPercent();
    if (zoom <= 103 || !mqDesktop.matches) { mc.style.display = "none"; return; }
    mc.style.display = "block";
    var g = mc.getContext("2d"), W = mc.width, H = mc.height;
    var k = Math.min((W - 8) / EXT_W, (H - 8) / EXT_H);
    g.clearRect(0, 0, W, H);
    g.fillStyle = "#07050a"; g.fillRect(0, 0, W, H);
    var human = MR.game.entities.find(function (e) { return e.isHuman; });
    CELL_TYPE.forEach(function (type, key) {
      var qr = key.split(",").map(Number);
      var p = MR.axialToPixel(qr[0], qr[1]);
      var vis = human ? MR.game.isVisibleTo(human, qr[0], qr[1]) : true;
      g.fillStyle = type === "mountain" ? "#8a5e3a" : (vis ? "#c2ac66" : "#2a2433");
      g.beginPath(); g.arc(W / 2 + p.x * k, H / 2 + p.y * k, 2.3, 0, Math.PI * 2); g.fill();
    });
    if (human) human.field.forEach(function (u) {
      var p = MR.axialToPixel(u.q, u.r);
      g.fillStyle = "#2bb3a8"; g.beginPath(); g.arc(W / 2 + p.x * k, H / 2 + p.y * k, 3.2, 0, Math.PI * 2); g.fill();
    });
    var rect = MR.canvas.getBoundingClientRect();
    var x0 = (0 - MR.offsetX) / MR.scale, x1 = (rect.width - MR.offsetX) / MR.scale;
    var y0 = (0 - MR.offsetY) / MR.scale, y1 = (rect.height - MR.offsetY) / MR.scale;
    g.strokeStyle = "#f2cf6b"; g.lineWidth = 1.5;
    g.strokeRect(W / 2 + x0 * k, H / 2 + y0 * k, (x1 - x0) * k, (y1 - y0) * k);
  }

  // ---- Posizione di mano / pulsante fine turno (solo schermi larghi) ----
  function applyLayout() {
    var layout = document.querySelector("#screen-game .game-layout");
    var center = document.getElementById("panel-map");
    var hand = document.getElementById("game-hand"), bar = document.getElementById("game-bottombar");
    if (!layout || !center || !hand || !bar) return;
    if (mqDesktop.matches) { layout.appendChild(hand); layout.appendChild(bar); }
    else { center.appendChild(hand); center.appendChild(bar); }
    if (MR.canvas) requestAnimationFrame(function () { MR.center(); MR.render(); });
  }

  // ---- Cronaca a scomparsa ----
  function initLog() {
    var log = document.getElementById("panel-log");
    if (log) log.addEventListener("click", function () { log.classList.toggle("open"); });
  }

  // ---- Zone dei giocatori: posto, ritratto con mummia, catene ----
  function badgeSvg(id, px) {
    var e = EM[id]; if (!e) return "";
    var paths = e.ops.map(function (op) {
      var col = op.c || e.color;
      return '<path d="' + op.d + '"' + (op.f ? ' fill="' + col + '"' : ' fill="none"') + (op.s ? ' stroke="' + col + '" stroke-width="' + op.s + '" stroke-linecap="round"' : "") + "/>";
    }).join("");
    return '<svg width="' + px + '" height="' + px + '" viewBox="-14 -14 28 28"><circle r="12.5" fill="#0b0a10" stroke="' + e.color + '" stroke-width="1.8"/><g transform="scale(0.72)">' + paths + "</g></svg>";
  }
  function portraitHtml(id) {
    var e = EM[id], c = e ? e.color : "#c9b27a", lines = "";
    for (var k = 0; k < 100; k += 9) lines += '<line x1="' + (k - 30) + '" y1="70" x2="' + (k + 30) + '" y2="0"/>';
    var svg = '<svg width="100%" height="100%" viewBox="0 0 60 70"><defs><clipPath id="hc"><ellipse cx="30" cy="36" rx="21" ry="26"/></clipPath></defs>' +
      '<ellipse cx="30" cy="36" rx="21" ry="26" fill="#cfc3a5" stroke="#6b5b3a" stroke-width="1.5"/><g clip-path="url(#hc)" stroke="#8d7c55" stroke-width="1.6">' + lines + "</g>" +
      '<ellipse cx="22" cy="33" rx="5" ry="2.6" fill="#0b0a10"/><ellipse cx="38" cy="33" rx="5" ry="2.6" fill="#0b0a10"/>' +
      '<circle cx="22" cy="33" r="1.7" fill="' + c + '"/><circle cx="38" cy="33" r="1.7" fill="' + c + '"/></svg>';
    return '<div class="portrait" style="--pc:' + c + '"><div class="arch">' + svg + '</div><div class="badge">' + badgeSvg(id, 26) + "</div></div>";
  }
  var COLOR_TO_ID = {};
  Object.keys(EM).forEach(function (id) { COLOR_TO_ID[EM[id].color.toUpperCase()] = id; });
  function decorateZones(root) {
    var order = ["top", "left", "right"], i = 0;
    root.querySelectorAll(".entity-panel").forEach(function (p) {
      var nameEl = p.querySelector(".entity-name");
      var human = nameEl && nameEl.classList.contains("human");
      var seat = human ? "bottom" : (order[i++] || "right");
      if (p.getAttribute("data-seat") !== seat) p.setAttribute("data-seat", seat);
      if (nameEl && nameEl.classList.contains("fallen")) p.setAttribute("data-fallen", "1");
      if (p.querySelector(".portrait")) return;
      var id = null, circ = p.querySelector("svg.emb circle");
      if (circ) id = COLOR_TO_ID[String(circ.getAttribute("stroke")).toUpperCase()] || null;
      if (id) p.insertAdjacentHTML("afterbegin", portraitHtml(id));
    });
  }
  function watch(id, fn) {
    var el = document.getElementById(id);
    if (!el || typeof MutationObserver === "undefined") return;
    var mo = new MutationObserver(function () { try { fn(el); } catch (e) {} mo.takeRecords(); });
    mo.observe(el, { childList: true, subtree: true });
    try { fn(el); } catch (e) {}
  }

  function init() {
    buildMapUi();
    applyLayout();
    if (mqDesktop.addEventListener) mqDesktop.addEventListener("change", applyLayout);
    initLog();
    watch("entities-panel", decorateZones);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
