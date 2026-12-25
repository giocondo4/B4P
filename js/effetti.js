// Animazioni e suoni. Non modifica il motore: osserva la mappa dopo ogni disegno.
// Animazioni spente con "Anti-epilessia" o "Animazioni" off; suoni spenti con "Audio" off.
(function () {
  "use strict";
  var MR = window.MapRenderer;
  if (!MR) return;
  function cfg() { try { return loadSettings(); } catch (e) { return {}; } }
  function animOk() { var c = cfg(); return c.animations !== false && !c.antiEpilessia; }

  // ---- Suoni generati dal codice ----
  var ac = null;
  function unlock() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!ac && A) ac = new A();
    if (ac && ac.state === "suspended") ac.resume();
  }
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("keydown", unlock, true);
  var SUONI = {                       // [frequenza, inizio, durata, forma]
    evoca: [[196, 0, .12, "triangle"], [294, .09, .18, "triangle"]],
    colpo: [[110, 0, .14, "square"], [70, .05, .16, "sawtooth"]],
    cura: [[523, 0, .12, "sine"], [784, .1, .22, "sine"]],
    morte: [[220, 0, .15, "sawtooth"], [147, .12, .18, "sawtooth"], [98, .26, .3, "sawtooth"]],
    turno: [[392, 0, .16, "sine"], [587, .14, .3, "sine"]],
    vittoria: [[392, 0, .18, "triangle"], [494, .16, .18, "triangle"], [587, .32, .18, "triangle"], [784, .48, .5, "triangle"]],
    sconfitta: [[294, 0, .3, "triangle"], [247, .28, .3, "triangle"], [196, .56, .6, "triangle"]]
  };
  function suona(nome) {
    if (!ac || cfg().audio === false) return;
    SUONI[nome].forEach(function (n) {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + n[1];
      o.type = n[3]; o.frequency.value = n[0];
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(n[3] === "sine" || n[3] === "triangle" ? .16 : .06, t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + n[2]);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + n[2] + .05);
    });
  }

  // ---- Effetti sulla mappa ----
  function fx(q, r, classe, testo) {
    if (!animOk() || !MR.canvas || !MR.canvas.offsetWidth) return;
    var rect = MR.canvas.getBoundingClientRect(), k = MR.canvas.offsetWidth / rect.width;
    var p = MR.axialToPixel(q, r);
    var x = (MR.offsetX + p.x * MR.scale) * k, y = (MR.offsetY + p.y * MR.scale) * k;
    if (x < 0 || y < 0 || x > MR.canvas.offsetWidth || y > MR.canvas.offsetHeight) return;
    var el = document.createElement("div");
    el.className = "fx " + classe; el.textContent = testo || "";
    el.style.left = x + "px"; el.style.top = y + "px";
    MR.canvas.parentElement.appendChild(el);
    setTimeout(function () { el.remove(); }, 1200);
  }

  var prima = null, partita = null, turno = null;
  function controlla() {
    document.documentElement.classList.toggle("fx-off", !animOk());
    var g = MR.game;
    if (!g || !g.entities) return;
    var io = g.entities.find(function (e) { return e.isHuman; });
    var ora = new Map();
    g.entities.forEach(function (e) {
      (e.field || []).forEach(function (u) {
        var vista = e === io || !io || g.isVisibleTo(io, u.q, u.r);
        ora.set(u.instanceId || u, { q: u.q, r: u.r, pv: u.currentHp, vista: vista });
      });
    });
    if (g !== partita) { partita = g; prima = ora; turno = g.currentEntity; return; }
    var suono = {};
    ora.forEach(function (u, id) {
      var v = prima.get(id);
      if (!u.vista) return;
      if (!v) { fx(u.q, u.r, "fx-evoca"); suono.evoca = 1; return; }
      var d = u.pv - v.pv;
      if (d < 0) { fx(u.q, u.r, "fx-danno", "\u2212" + (-d)); suono.colpo = 1; }
      if (d > 0) { fx(u.q, u.r, "fx-cura", "+" + d); suono.cura = 1; }
    });
    prima.forEach(function (v, id) {
      if (!ora.has(id) && v.vista) { fx(v.q, v.r, "fx-morte", "\u2620\uFE0E"); suono.morte = 1; }
    });
    prima = ora;
    if (g.currentEntity !== turno) { turno = g.currentEntity; if (turno && turno.isHuman) suono.turno = 1; }
    Object.keys(suono).forEach(suona);
  }
  var disegna = MR.render;
  MR.render = function () {
    var r = disegna.apply(this, arguments);
    try { controlla(); } catch (e) {}
    return r;
  };

  // ---- Fine partita ----
  var fine = document.getElementById("endgame-modal"), suonata = false;
  if (fine) new MutationObserver(function () {
    var aperta = fine.style.display === "flex";
    if (aperta && !suonata) suona(/vittoria/i.test(document.getElementById("endgame-title").textContent) ? "vittoria" : "sconfitta");
    suonata = aperta;
  }).observe(fine, { attributes: true, attributeFilter: ["style"] });

  var st = document.createElement("style");
  st.textContent =
    "html.fx-off [id$=\"-modal\"] > div,html.fx-off #temple-spirit-overlay > div{animation:none!important}" +
    ".fx{position:absolute;z-index:7;pointer-events:none;transform:translate(-50%,-50%);font:800 24px Cinzel,serif;text-shadow:0 2px 4px #000,0 0 8px #000}" +
    ".fx-danno{color:#ff6b5e;animation:fx-sale 1.1s ease-out forwards}" +
    ".fx-cura{color:#7be08a;animation:fx-sale 1.1s ease-out forwards}" +
    ".fx-morte{color:#e8dfc4;font-size:34px;animation:fx-sale 1.15s ease-out forwards}" +
    ".fx-evoca{width:46px;height:46px;border:3px solid #f2cf6b;border-radius:50%;box-shadow:0 0 14px #f2cf6b;animation:fx-atterra .7s ease-out forwards}" +
    "@keyframes fx-sale{0%{opacity:0;margin-top:0}15%{opacity:1}70%{opacity:1}100%{opacity:0;margin-top:-46px}}" +
    "@keyframes fx-atterra{0%{opacity:0;transform:translate(-50%,-50%) scale(2.4)}40%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(.7)}}";
  document.head.appendChild(st);
})();
