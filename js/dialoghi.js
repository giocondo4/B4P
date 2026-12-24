// =====================================================
// DIALOGHI – filtro dei messaggi "Ho capito"
// Modalita' normale: il giocatore vede solo cio' che deve sapere.
// Modalita' "Leggi ogni singolo log" (Impostazioni): tutto come prima.
// Non modifica il motore di gioco: filtra solo cio' che viene mostrato.
// =====================================================
(function () {
  "use strict";

  function debugAll() {
    try { return !!(typeof loadSettings === "function" && loadSettings().leggiTutto); } catch (e) { return false; }
  }
  function plain(html) { return String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
  var PREFIX = /^\[\d\d:\d\d:\d\d T(\d+)\]\s*/;
  function human() {
    var g = window.game;
    return g && g.entities ? g.entities.find(function (e) { return e.isHuman; }) : null;
  }

  // ---- Classificazione dei messaggi di cronaca ----
  var RE = {
    tech: /^\[AI\]|=== PARTITA|^Primo giocatore|\u2014 mano: \d+ carte|sta pensando|_finishDraft|effetto parziale|Evento non gestito|Uscita sconosciuta|In attesa di trappola|manaSx=|^\[CADUTO\]|Artefatto assente sul campo: conferma|Cella speciale sbloccata|\(path \d|timeout IA|Scelta evento non valida/i,
    draft: /colore principale|ha scelto la bustina|sceglie il colore|^Giro \d del draft|Draft stile 7|^Draft terminato/i,
    turn: /^--- Turno \d+/,
    endturn: /termina il turno\.?$/,
    explore: /^Esagono scoperto/,
    auto: /riceve Spirito del Tempio|Spirito del Tempio \u00e8 stato distrutto|tempio occupato da|Spirito non evocato|mantiene .* sul tempio|non \u00e8 pi\u00f9 avvizzita/i,
    err: /Mana insufficiente|Non puoi|SOLO sul|Cella occupata|Montagne invalicabili|non raggiungibile|^Seleziona|^Selezionat|Modalit\u00e0 Muovi|^Bersaglio|annullat|^Devi |Puoi evocare|Termina l.azione|Non hai abbastanza|Puoi sacrificare|Clicca|Risolvi prima|Cella alleata|Cella inesplorata|Nessun percorso|Nessun bersaglio|Nessuna carta disponibile|Nessun tempio|la recluta non trova|nessuna casella libera|non trova uscita|Sacrifici completati|^Sacrificato:|^Evocazione|I Mostrissimi si evocano|Le Trappole si attivano|Attacco fallito|Casella non valida|Altro passo|Scegli una carta|Nessun Mostrissimo/i,
    fx: /[+\u2212]\d+ (PV|ATK|scud)|\+\d+\/\+\d+|ottiene|\bcura\b|viene curato|si sacrifica|scarta|avvizzit|mana \(ora|guadagna 1 mana|Tutti gli alleati|^Alleati|subisce \d+|Scudo assorbe|Contrattacco|Danno riflesso|preventivo|^Rito|^Agguato|^Offerta|^Tenebre|^Uscita di|torna in mano|\bscudo\b|\bscudi\b/i,
    global: /vince la partita|decade|Caduto|Nebbia di Guerra|Occhio Eterno|Partita terminata|nebbia squarciata/i
  };
  function classify(txt) {
    if (RE.tech.test(txt)) return "tech";
    if (RE.draft.test(txt)) return "draft";
    if (RE.turn.test(txt)) return "turn";
    if (RE.endturn.test(txt)) return "endturn";
    if (RE.explore.test(txt)) return "explore";
    if (RE.auto.test(txt)) return "auto";
    if (RE.global.test(txt)) return "global";
    if (RE.err.test(txt)) return "err";
    if (RE.fx.test(txt)) return "fx";
    return "evt";
  }
  // chi agisce: l'entita' il cui nome apre il messaggio (es. "IA-2 lega...")
  function actorOf(txt) {
    var g = window.game;
    if (!g || !g.entities) return null;
    var best = null;
    g.entities.forEach(function (e) {
      if (e.name && txt.indexOf(e.name + " ") === 0 && (!best || e.name.length > best.name.length)) best = e;
    });
    return best;
  }
  // true = il giocatore puo' vedere la scena, false = no (nebbia di guerra), null = non si capisce
  function seenByHuman(txt) {
    var g = window.game, h = human();
    if (!g || !h || !g.isVisibleTo) return null;
    var m = /\((-?\d+),\s*(-?\d+)\)/.exec(txt);
    try {
      if (m) return !!g.isVisibleTo(h, Number(m[1]), Number(m[2]));
      var actor = actorOf(txt);
      var pool = actor ? [actor] : g.entities;
      var found = false;
      for (var i = 0; i < pool.length; i++) {
        var field = pool[i].field || [];
        for (var j = 0; j < field.length; j++) {
          var u = field[j];
          if (u && u.name && u.name.length > 3 && txt.indexOf(u.name) >= 0) {
            found = true;
            if (g.isVisibleTo(h, u.q, u.r)) return true;
          }
        }
      }
      return found ? false : null;
    } catch (e) { return null; }
  }
  function byHuman(txt) {
    var h = human(), a = actorOf(txt);
    return !!(h && ((a && a === h) || (h.name && txt.indexOf(h.name) === 0)));
  }
  // verdetto per la finestra: popup | toast | none
  function popupVerdict(txt) {
    var k = classify(txt);
    if (k === "tech" || k === "draft" || k === "explore" || k === "auto" || k === "fx" || k === "endturn") return "none";
    if (k === "turn") return "toast";
    if (k === "err") return "toast";
    if (k === "global") return "popup";
    if (/^\ud83d\udcdc/.test(txt)) return "none";           // evento: lo racconta la sua finestra
    if (byHuman(txt)) return "popup";
    return seenByHuman(txt) === true ? "popup" : "none";
  }
  // verdetto per la riga di cronaca: true = nascondi
  function logHide(txt) {
    var k = classify(txt);
    if (k === "tech" || k === "draft" || k === "explore") return true;
    if (k === "endturn" || k === "auto") return !byHuman(txt);
    if (k === "evt" || k === "fx") return !byHuman(txt) && seenByHuman(txt) !== true;
    return false;
  }
  window.__dlTest = { classify: classify, popupVerdict: popupVerdict, logHide: logHide };

  // ---- Testi piu' chiari (solo per cio' che riguarda il giocatore) ----
  function friendly(txt) {
    var h = human(), m;
    if (h && h.name && txt.indexOf(h.name) === 0) {
      if ((m = /^.+?: tempio occupato da (.+?) con Artefatto \u2014 Spirito non evocato$/.exec(txt))) return "Il tuo tempio \u00e8 occupato da " + m[1] + " con l'Artefatto: lo Spirito del Tempio non compare.";
      if ((m = /^.+?: tempio occupato da (.+?) \(potenza (\d+)\) \u2192 sostituito dallo Spirito$/.exec(txt))) return m[1] + " (potenza " + m[2] + ") lascia il tuo tempio: al suo posto compare lo Spirito del Tempio.";
      if ((m = /^.+?: tempio occupato da (.+?) pi\u00f9 forte \(potenza (\d+)\) \u2014 Spirito non evocato$/.exec(txt))) return m[1] + " sul tuo tempio \u00e8 pi\u00f9 forte (potenza " + m[2] + "): lo Spirito non compare.";
      if (/^.+? riceve Spirito del Tempio \(1\/1\) sul tempio\.$/.test(txt)) return "Ricevi lo Spirito del Tempio (1/1) sul tuo tempio.";
      if ((m = /^.+? mantiene (\S+) sul tempio \u2014 Spirito non evocato$/.exec(txt))) return "Mantieni la creatura sul tuo tempio (potenza " + m[1] + "): lo Spirito non compare.";
    }
    return txt.replace(/^--- (.*) ---$/, "$1").replace(/\s*manaSx=\d+/g, "").replace(/\s*\(v\d+\)/g, "");
  }
  window.__dlTest.friendly = friendly;

  // ---- Avvisi brevi (non bloccanti) ----
  var lastToast = { t: "", at: 0 };
  function toast(text, warn) {
    var layer = document.getElementById("toast-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "toast-layer";
      document.body.appendChild(layer);
    }
    var now = Date.now();
    if (text === lastToast.t && now - lastToast.at < 1500) return;
    lastToast = { t: text, at: now };
    while (layer.children.length >= 3) layer.removeChild(layer.firstChild);
    var el = document.createElement("div");
    el.className = "toast" + (warn ? " warn" : "");
    el.textContent = text;
    layer.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    setTimeout(function () { el.classList.remove("show"); setTimeout(function () { el.remove(); }, 250); }, 2600 + Math.min(2000, text.length * 25));
  }
  function toastText(txt, kind) {
    var m = /^--- Turno (\d+): (.+?) \(Mana/.exec(txt);
    if (m) {
      var h = human();
      return h && m[2] === h.name ? "Tocca a te \u2014 turno " + m[1] : "Turno " + m[1] + " \u00b7 " + m[2];
    }
    return txt.replace(/\s*\(\-?\d+,\s*\-?\d+\)/g, "").replace(/^\ud83d[\udc00-\udfff]\s*/, "");
  }

  // ---- Intercetta le finestre "Ho capito" ----
  var origEnqueue = window.enqueueGamePopup;
  if (typeof origEnqueue === "function") {
    window.enqueueGamePopup = function (message, opts) {
      if (debugAll()) return origEnqueue.apply(this, arguments);
      var m = PREFIX.exec(plain(message));
      if (!m) return origEnqueue.apply(this, arguments);           // messaggi senza orario: atmosfera, esplorazione, fine partita
      var txt = plain(message).replace(PREFIX, "");
      var v = popupVerdict(txt);
      if (v === "none") return;
      if (v === "toast") { toast(toastText(txt), classify(txt) === "err"); return; }
      var o = Object.assign({}, opts || {}, { playerLabel: null });
      return origEnqueue.call(this, String(message).replace(PREFIX, ""), o);
    };
  }

  // ---- Draft: "Sei pronto?" nel momento giusto ----
  var origAtm = window.showDraftAtmosphere;
  if (typeof origAtm === "function") {
    window.showDraftAtmosphere = function (message, onContinue) {
      if (debugAll()) return origAtm.apply(this, arguments);
      var p = plain(message);
      if (/^Sei pronto\?/.test(p) || /stanno ancora valutando/.test(p)) {
        if (typeof onContinue === "function") onContinue();
        return;
      }
      if (/nuovamente, comincia/.test(p)) message = "Sei pronto?<br>" + message;
      return origAtm.call(this, message, onContinue);
    };
  }

  // ---- Cronaca: toglie orario e righe tecniche ----
  function decorateLog(root) {
    var dbg = debugAll();
    root.querySelectorAll(".log-entry").forEach(function (el) {
      if (el.getAttribute("data-dl") === (dbg ? "d" : "n")) return;
      var raw = el.getAttribute("data-raw");
      if (raw === null) { raw = el.textContent; el.setAttribute("data-raw", raw); }
      el.setAttribute("data-dl", dbg ? "d" : "n");
      var m = PREFIX.exec(raw);
      var txt = raw.replace(PREFIX, "");
      if (dbg) { el.textContent = raw; el.classList.remove("lg-hide"); return; }
      el.textContent = (m ? "T" + m[1] + " \u00b7 " : "") + friendly(txt);
      el.classList.toggle("lg-hide", logHide(txt));
    });
  }
  function watchLog() {
    var el = document.getElementById("game-log");
    if (!el || typeof MutationObserver === "undefined") return;
    var mo = new MutationObserver(function () { try { decorateLog(el); } catch (e) {} mo.takeRecords(); });
    mo.observe(el, { childList: true, subtree: true });
    window.__dlRefresh = function () { el.querySelectorAll(".log-entry").forEach(function (x) { x.removeAttribute("data-dl"); }); decorateLog(el); mo.takeRecords(); };
  }

  // ---- Impostazioni: "Leggi ogni singolo log" ----
  function injectSetting(panel) {
    if (!panel || panel.querySelector("#set-leggi-tutto")) return;
    var auto = panel.querySelector("#set-auto-hocapito");
    var label = auto && auto.closest("label");
    if (!label) return;
    var n = document.createElement("label");
    n.style.cssText = label.style.cssText;
    n.innerHTML = '<span>Leggi ogni singolo log <small style="opacity:.6">(debug)</small></span><input type="checkbox" id="set-leggi-tutto">';
    label.insertAdjacentElement("afterend", n);
    var cb = n.querySelector("input");
    cb.checked = debugAll();
    cb.onchange = function () {
      var s = loadSettings();
      s.leggiTutto = cb.checked;
      saveSettings(s);
      if (typeof userSettings !== "undefined") userSettings.leggiTutto = cb.checked;
      if (window.__dlRefresh) window.__dlRefresh();
    };
  }
  function watchSettings() {
    var mo = new MutationObserver(function (recs) {
      recs.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.id === "settings-panel") injectSetting(n); }); });
    });
    mo.observe(document.body, { childList: true });
  }

  // ---- Avvisi del browser sostituiti da una finestra del gioco ----
  function closeNotice() { var o = document.getElementById("notice-overlay"); if (o) o.remove(); }
  function showNotice(msg) {
    closeNotice();
    var o = document.createElement("div");
    o.id = "notice-overlay";
    var box = document.createElement("div");
    box.className = "notice-box";
    var t = document.createElement("div");
    t.className = "notice-title";
    t.textContent = "Avviso";
    var p = document.createElement("div");
    p.className = "notice-text";
    p.textContent = String(msg);
    var b = document.createElement("button");
    b.className = "btn btn-primary";
    b.textContent = "Ok";
    b.onclick = closeNotice;
    box.appendChild(t); box.appendChild(p); box.appendChild(b);
    o.appendChild(box);
    o.addEventListener("click", function (e) { if (e.target === o) closeNotice(); });
    document.body.appendChild(o);
  }
  window.alert = function (msg) { showNotice(msg); };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeNotice(); });

  function init() { watchLog(); watchSettings(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
