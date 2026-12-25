// =====================================================
// EGITTO – contenitore 1366x768, 3 colonne, zoom 100%-500%, anteprime carte
// Non modifica il motore di gioco. Per tornare al look precedente basta
// togliere css/egitto.css e js/egitto.js da index.html.
// =====================================================
(function () {
  "use strict";
  var MR = window.MapRenderer;
  var EM = window.PENUMBRA_EMBLEMS || {};
  var EXT_W = 630, EXT_H = 564;            // ingombro reale della mappa (px a size 28, scala 1)
  var STAGE_W = 1366, STAGE_H = 768;
  var root = document.documentElement;
  var stageOn = false;

  // ---- Contenitore: il sito vive in uno spazio 1366x768 ridimensionato in proporzione ----
  function stageUpdate() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var on = vw >= 920 && vh >= 520 && vw > vh;
    if (on) {
      var S = Math.min(vw / STAGE_W, vh / STAGE_H);
      root.style.setProperty("--S", S);
      root.style.setProperty("--ox", ((vw - STAGE_W * S) / 2) + "px");
      root.style.setProperty("--oy", ((vh - STAGE_H * S) / 2) + "px");
    }
    var changed = on !== stageOn;
    stageOn = on;
    root.classList.toggle("stage-on", on);
    root.classList.toggle("mobile-on", !on);
    if (changed) { closeDrawers(); }
    if (changed) applyLayout();
    recenterSoon();
  }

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

  // ---- Inquadratura, zoom e spostamento (la mappa lavora in pixel reali dello schermo) ----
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
  // Ricentra solo a inizio partita: poi conserva zoom e punto inquadrato
  var viewGame = null, viewW = 0, viewH = 0;
  MR.center = function () {
    this.resizeCanvas();
    var rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var keep = viewGame === this.game && viewW > 0 && this.fitScale > 0;
    var z = 1, cx = 0, cy = 0;
    if (keep) {
      z = Math.min(5, Math.max(1, this.scale / this.fitScale));
      cx = (viewW / 2 - this.offsetX) / this.scale;
      cy = (viewH / 2 - this.offsetY) / this.scale;
    }
    this.size = 28;
    this.fitScale = Math.max(0.2, Math.min(rect.width * 0.97 / EXT_W, rect.height * 0.97 / EXT_H));
    this.scale = this.fitScale * z;
    this.offsetX = rect.width / 2 - cx * this.scale;
    this.offsetY = rect.height / 2 - cy * this.scale;
    viewGame = this.game; viewW = rect.width; viewH = rect.height;
  };
  var recTimer = null;
  function recenterSoon() {
    clearTimeout(recTimer);
    recTimer = setTimeout(function () {
      var hh = document.getElementById("game-hand"); if (hh) fitHand(hh);
      if (!MR.canvas) return;
      MR.center();
      MR.render();
    }, 220);
  }
  var origRender = MR.render;
  var fixFrame = 0;
  MR.render = function () {
    if (!this.canvas || !this.ctx) return origRender.call(this);
    clampPan.call(this);
    var real = this.ctx;
    this.ctx = paletteProxy(real);
    try { origRender.call(this); } finally { this.ctx = real; }
    updateZoomUi();
    drawMini();
    // Se il riquadro cambia subito dopo il disegno (pannelli ricreati dal gioco), ridisegna
    cancelAnimationFrame(fixFrame);
    fixFrame = requestAnimationFrame(function () {
      var r = MR.canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      if (r.height && (Math.abs(MR.canvas.width - r.width * d) > 2 || Math.abs(MR.canvas.height - r.height * d) > 2)) MR.render();
    });
  };

  // ---- Interfaccia zoom + minimappa ----
  function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy) || 1; }
  function buildMapUi() {
    var panel = document.getElementById("panel-map");
    if (!panel || document.getElementById("zoom-ui")) return;
    var ui = document.createElement("div");
    ui.id = "zoom-ui";
    ui.innerHTML = '<button type="button" id="zoom-in" aria-label="Avvicina">+</button>' +
      '<input id="zoom-range" type="range" min="100" max="500" step="5" value="100" aria-label="Zoom">' +
      '<button type="button" id="zoom-out" aria-label="Allontana">\u2212</button><span id="zoom-label">100%</span>';
    panel.appendChild(ui);
    // Telefono: lo zoom sta chiuso in una lente; un tocco apre e richiude la barra
    var lens = document.createElement("button");
    lens.type = "button"; lens.id = "zoom-toggle"; lens.textContent = "\uD83D\uDD0D";
    lens.setAttribute("aria-label", "Zoom"); lens.setAttribute("aria-expanded", "false");
    lens.addEventListener("click", function () { lens.setAttribute("aria-expanded", String(ui.classList.toggle("open"))); });
    ui.insertBefore(lens, ui.firstChild);
    var mini = document.createElement("canvas");
    mini.id = "minimap"; mini.width = 132; mini.height = 138;
    panel.appendChild(mini);
    var ib = document.createElement("button");
    ib.id = "open-info"; ib.type = "button"; ib.className = "btn open-drawer"; ib.textContent = "Info";
    ib.setAttribute("aria-pressed", "false");
    ib.addEventListener("click", toggleInfo);
    panel.appendChild(ib);
    document.getElementById("zoom-in").addEventListener("click", function () { zoomCenter(1.25); });
    document.getElementById("zoom-out").addEventListener("click", function () { zoomCenter(1 / 1.25); });
    document.getElementById("zoom-range").addEventListener("input", function (e) {
      zoomCenter((Number(e.target.value) / 100) / (MR.scale / MR.fitScale));
    });
    panel.addEventListener("wheel", function (e) {
      if (e.target !== MR.canvas) return;
      e.preventDefault();
      e.stopPropagation();
      zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1 / 1.18 : 1.18);
    }, { capture: true, passive: false });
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
        zoomAt((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2, d / tState.d);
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
    if (zoom <= 103 || !stageOn) { mc.style.display = "none"; return; }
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

  // ---- Posizione di mano / fine turno / cronaca / pozzo ----
  function applyLayout() {
    var layout = document.querySelector("#screen-game .game-layout");
    var center = document.getElementById("panel-map");
    var hand = document.getElementById("game-hand"), bar = document.getElementById("game-bottombar");
    var log = document.getElementById("panel-log"), pool = document.getElementById("mostrissimi-panel");
    if (!layout || !center || !hand || !bar) return;
    var logSec = document.getElementById("log-section"), poolSec = document.getElementById("pool-section");
    layout.appendChild(hand); layout.appendChild(bar);
    if (logSec && log) logSec.appendChild(log);
    if (poolSec && pool) poolSec.appendChild(pool);
    if (MR.canvas) requestAnimationFrame(function () { MR.center(); MR.render(); });
  }

  // ---- Pannelli laterali ----
  function buildPanels() {
    var layout = document.querySelector("#screen-game .game-layout");
    if (!layout || document.getElementById("left-panel")) return;
    var left = document.createElement("div");
    left.id = "left-panel"; left.className = "side-panel";
    left.innerHTML = '<div class="side-head"><button class="side-toggle" id="left-toggle" type="button" aria-label="Apri o chiudi il pannello">\u25C0</button><span class="side-title">ANTEPRIMA</span></div>' +
      '<div class="side-body"><div id="preview-slot"></div></div>';
    var right = document.createElement("div");
    right.id = "right-panel"; right.className = "side-panel";
    right.innerHTML = '<div class="side-head"><button class="side-toggle" id="right-toggle" type="button" aria-label="Apri o chiudi il pannello">\u25B6</button><span class="side-title">CRONACA</span></div>' +
      '<div class="side-body"><div id="log-section" title="Clic per ingrandire"></div><div class="side-sub">MOSTRISSIMI</div><div id="pool-section" title="Clic per ingrandire"></div></div>';
    layout.appendChild(left); layout.appendChild(right);
    var bd = document.createElement("div");
    bd.id = "drawer-backdrop";
    bd.addEventListener("click", closeDrawers);
    layout.appendChild(bd);
    document.getElementById("left-toggle").addEventListener("click", function () { togglePanel("left"); });
    document.getElementById("right-toggle").addEventListener("click", function () { togglePanel("right"); });
    document.getElementById("log-section").addEventListener("click", function () { openFs("CRONACA", logHtml()); });
    document.getElementById("pool-section").addEventListener("click", function () {
      var pool = document.getElementById("mostrissimi-panel");
      openFs("MOSTRISSIMI", '<div class="fs-cards">' + (pool ? pool.innerHTML : "") + "</div>");
    });
    renderPreview();
  }
  function closeDrawers() {
    var layout = document.querySelector("#screen-game .game-layout");
    if (layout) layout.classList.remove("drawer-left-open", "drawer-right-open");
  }
  // Telefono: un solo tasto accende/spegne Anteprima + Cronaca senza oscurare il gioco
  function infoOn() { var l = document.querySelector("#screen-game .game-layout"); return !!(l && l.classList.contains("info-on")); }
  function toggleInfo() {
    var l = document.querySelector("#screen-game .game-layout");
    if (!l) return;
    var on = l.classList.toggle("info-on");
    document.getElementById("open-info").setAttribute("aria-pressed", String(on));
    armed = null; hoverCard = null; renderPreview();
    recenterSoon();
  }
  // Con le info accese: primo tocco = anteprima, secondo tocco sulla stessa carta = apre la carta
  var armed = null;
  function wireTap() {
    var hand = document.getElementById("game-hand");
    if (!hand) return;
    hand.addEventListener("click", function (e) {
      if (stageOn || !infoOn()) return;
      var card = e.target.closest && e.target.closest(".hand-card");
      if (!card) return;
      var nm = card.querySelector(".name") || card.children[1];
      var c = nm ? cardByName(nm.textContent) : null;
      if (!c) return;
      if (armed === c.name) { armed = null; return; }
      e.stopPropagation();
      armed = c.name; hoverCard = c; renderPreview();
    }, true);
  }
  function togglePanel(side) {
    if (!stageOn) { closeDrawers(); return; }
    var layout = document.querySelector("#screen-game .game-layout");
    var cls = side + "-collapsed";
    layout.classList.toggle(cls);
    setTimeout(function () { var h = document.getElementById("game-hand"); if (h) fitHand(h); }, 260);
    document.getElementById(side + "-toggle").textContent = layout.classList.contains(cls) ? (side === "left" ? "\u25B6" : "\u25C0") : (side === "left" ? "\u25C0" : "\u25B6");
    recenterSoon();
  }
  function expandLeft() {
    var layout = document.querySelector("#screen-game .game-layout");
    if (layout && layout.classList.contains("left-collapsed")) togglePanel("left");
  }

  // ---- Schermo intero (cronaca, pozzo) ----
  function openFs(title, html) {
    closeFs();
    var o = document.createElement("div");
    o.id = "fs-overlay";
    o.innerHTML = '<div class="fs-box"><div class="fs-head"><b>' + title + '</b><button type="button" class="btn" id="fs-close">Chiudi</button></div><div class="fs-body">' + html + "</div></div>";
    document.body.appendChild(o);
    o.addEventListener("click", function (e) { if (e.target === o) closeFs(); });
    document.getElementById("fs-close").addEventListener("click", closeFs);
  }
  function closeFs() { var o = document.getElementById("fs-overlay"); if (o) o.remove(); }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeFs(); });
  function logHtml() {
    var g = window.game;
    var items = (g && g.log ? g.log.slice(-150).reverse() : []);
    return items.map(function (l) { return '<div class="log-entry' + (l.important ? " important" : "") + '">' + l.msg + "</div>"; }).join("") || "<p>Nessun evento.</p>";
  }

  // ---- Anteprima carta (sinistra): carta attiva del messaggio oppure carta sotto il mouse ----
  var BAND = { mostro: "#1d8f84", mostrissimo: "#c9602a", maledizione: "#8e3ea8", trappola: "#c9731c", artefatto: "#c9a227" };
  var activeCard = null, hoverCard = null, activeMsg = "";
  var cardList = null;
  function allCards() {
    if (!cardList && typeof ALL_CARDS !== "undefined") {
      cardList = ALL_CARDS.concat((typeof MOSTRISSIMI !== "undefined" ? MOSTRISSIMI : []).map(function (m) {
        return Object.assign({ type: "mostrissimo" }, m);
      }));
    }
    return cardList || [];
  }
  function cardByName(name) {
    name = String(name || "").replace(/\s+/g, " ").trim().toLowerCase();
    var list = allCards();
    for (var i = 0; i < list.length; i++) if (String(list[i].name || "").toLowerCase() === name) return list[i];
    return null;
  }
  function cardInText(txt) {
    txt = String(txt || "").toLowerCase();
    var best = null;
    allCards().forEach(function (c) {
      var n = String(c.name || "").toLowerCase();
      if (n.length >= 4 && txt.indexOf(n) >= 0 && (!best || n.length > String(best.name).length)) best = c;
    });
    return best;
  }
  function cardHtml(c) {
    var t = String(c.type || "").toLowerCase();
    var cost = c.cost !== undefined ? " \u00b7 Costo " + c.cost : "";
    var stats = (c.atk !== undefined) ? '<div class="pv-stats"><span class="pv-stat pv-atk">ATK ' + (c.atk || 0) + '</span><span class="pv-stat pv-hp">PV ' + (c.hp || 0) + "</span></div>" : "";
    var meta = [c.color ? "Colore: " + c.color : "", c.sacrifice ? "Sacrifici: " + c.sacrifice : ""].filter(Boolean).join(" \u00b7 ");
    return '<div class="pv"><div class="pv-band" style="background:' + (BAND[t] || "#546E7A") + '">' + (c.type || "Carta") + cost + '</div><div class="pv-body"><div class="pv-name">' + (c.name || "") + "</div>" + stats +
      '<div class="pv-effect">' + String(c.effect || "").replace(/\n/g, "<br>") + '</div><div class="pv-meta">' + meta + "</div></div></div>";
  }
  function renderPreview() {
    var slot = document.getElementById("preview-slot");
    if (!slot) return;
    var c = hoverCard || activeCard;
    var ov = document.getElementById("action-popup-overlay");
    if (c) slot.innerHTML = cardHtml(c);
    else if (ov && activeMsg) slot.innerHTML = '<div class="pv-msg"><small>ORA</small>' + activeMsg + "</div>";
    else slot.innerHTML = '<div class="pv pv-empty"><b>\u2625</b>' + (stageOn ? "Passa il mouse su" : "Tocca") + " una carta per vederla qui.</div>";
    if (ov) ov.classList.toggle("nomsg", !c && !!activeMsg);
  }
  function wireHover(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("mouseover", function (e) {
      var card = e.target.closest && e.target.closest(".hand-card");
      if (!card || !el.contains(card)) return;
      var nm = card.querySelector(".name");
      var c = nm ? cardByName(nm.textContent) : null;
      if (c && c !== hoverCard) { hoverCard = c; renderPreview(); }
    });
    el.addEventListener("mouseout", function (e) {
      var to = e.relatedTarget;
      if (to && el.contains(to) && to.closest && to.closest(".hand-card")) return;
      if (hoverCard && (stageOn || !infoOn())) { hoverCard = null; renderPreview(); }
    });
  }
  function watchPopups() {
    var mo = new MutationObserver(function (recs) {
      recs.forEach(function (r) {
        r.addedNodes.forEach(function (n) {
          if (n.id === "action-popup-overlay") {
            var m = n.querySelector("#action-popup-msg");
            activeMsg = m ? m.textContent.replace(/\s+/g, " ").trim() : "";
            activeCard = cardInText(activeMsg);
            if (stageOn) expandLeft();
            renderPreview();
          }
        });
        r.removedNodes.forEach(function (n) {
          if (n.id === "action-popup-overlay" && !document.getElementById("action-popup-overlay")) {
            activeMsg = ""; activeCard = null; renderPreview();
          }
        });
      });
    });
    mo.observe(document.body, { childList: true });
  }

  // ---- Mano: sovrapposizione automatica in base al numero di carte ----
  function fitHand(hand) {
    var cards = hand.querySelectorAll(".hand-card:not(.hand-card-artifact)");
    cards.forEach(function (c) {
      if (c.getAttribute("data-cost")) return;
      var m = /Costo\s+(\d+)/i.exec(c.textContent || "");
      if (m) c.setAttribute("data-cost", m[1]);
    });
    if (!stageOn) { hand.style.removeProperty("--ov"); return; }
    var n = cards.length;
    var art = hand.querySelector(".hand-card-artifact");
    var avail = hand.clientWidth - 142 - 200 - (art ? 70 : 0);
    var cw = 100;
    var ov = 0;
    if (n > 1 && n * cw > avail) ov = (n * cw - avail) / (n - 1);
    hand.style.setProperty("--ov", Math.min(ov, cw - 30).toFixed(1) + "px");
  }

  // ---- Zone dei giocatori: ritratto con mummia + stemma ----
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
  function decorateZones(root_) {
    root_.querySelectorAll(".entity-panel").forEach(function (p) {
      var nameEl = p.querySelector(".entity-name");
      var human = nameEl && nameEl.classList.contains("human");
      var seat = human ? "bottom" : "top";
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
    buildPanels();
    toggleInfo();                         // sul telefono Info parte accesa
    stageUpdate();
    applyLayout();
    window.addEventListener("resize", stageUpdate);
    window.addEventListener("orientationchange", function () { setTimeout(stageUpdate, 200); });
    wireHover("game-hand");
    wireHover("mostrissimi-panel");
    wireTap();
    watchPopups();
    watch("entities-panel", decorateZones);
    watch("game-hand", fitHand);
    if (typeof ResizeObserver !== "undefined") {
      var pm = document.getElementById("panel-map");
      if (pm) new ResizeObserver(recenterSoon).observe(pm);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
