// Codex: enciclopedia delle carte (lette dal gioco) e regole.
(function () {
  "use strict";
  var RIASSUNTO = "<article id=\"cx-riassunto\"><h3>Benvenuto nella Penumbra</h3>\n<p>Quattro entità si contendono una terra avvolta dalla nebbia. Ognuna ha un Tempio, un piccolo esercito di carte e un Artefatto da non perdere mai. Tu sei una di loro: le altre tre vorrebbero restare sole.</p>\n<p>Tutto comincia con il <a href=\"#d-draft\">draft</a>: per tre giri scegli una bustina di carte di un colore, e la tua mano prende forma. Poi la partita scorre a turni. Il tuo <a href=\"#d-turno\">mana</a> cresce ogni volta, e con quello <a href=\"#d-evocare\">evochi creature</a> sul tuo Tempio, le fai <a href=\"#d-muovere\">avanzare nella nebbia</a>, <a href=\"#d-attacco\">attacchi</a> chi ti capita a tiro o tieni pronta una <a href=\"#d-magie\">trappola</a> per il turno altrui. La mappa nasconde <a href=\"#d-mappa\">luoghi ed eventi</a>: alcuni ti premiano, altri no. Quando sei pronto puoi sacrificare i tuoi per richiamare un <a href=\"#d-mostrissimi\">Mostrissimo</a>.</p>\n<h3>Com’è fatta una carta</h3>\n<div class=\"cx-carta cx-mostro cx-esempio\"><div class=\"cx-banda\">① Mostro · ② Costo 2</div><h4>③ Nome della creatura</h4><div class=\"cx-stat\">④ ATK 2 · PV 3</div><p>⑤ Il suo effetto speciale.</p><small>⑥ Colore</small></div>\n<p>In alto trovi ① il <b>tipo</b> e ② il <b>costo</b> in mana. Sotto, ③ il <b>nome</b>. Le creature hanno ④ <b>ATK</b>, il danno che fanno, e <b>PV</b>, quanto danno reggono. Poi ⑤ l’<b>effetto</b>: se inizia con «ETB» scatta quando la creatura entra in campo. Infine ⑥ il <b>colore</b>. I Mostrissimi, al posto del costo, indicano quanti sacrifici chiedono.</p>\n<h3>Come si vince, come si perde</h3>\n<p><b>Vinci</b> se resti l’ultima entità in gioco. <b>Perdi</b> se alla fine del tuo turno il tuo <a href=\"#d-artefatto\">Artefatto</a> non è sul campo: diventi un Caduto. Proteggere chi lo porta conta più di qualsiasi attacco.</p></article>";
  var DETTAGLI = [["draft", "Il draft", "Tre giri, con il verso che si alterna. A ogni scelta prendi tutte e 3 le carte di una bustina. La prima bustina decide il tuo colore principale e contiene una carta leggendaria da 6. Alla fine ricevi l’Artefatto."], ["turno", "Turno e mana", "A ogni tuo turno il mana massimo cresce di 1 e si ricarica. Le creature avvizzite si risvegliano."], ["evocare", "Evocare", "I mostri si evocano solo sul tuo Tempio, pagando il costo. Sul tuo Tempio compare anche lo Spirito del Tempio (1/1); se è occupato, a volte puoi scegliere se sacrificare chi c’è."], ["muovere", "Muoversi", "Il primo passo è gratuito, gli altri costano mana. Le Montagne non si attraversano. Chi entra in territorio inesplorato diventa avvizzito e per quel turno si ferma."], ["attacco", "Combattere", "Si attacca un nemico adiacente. Se sopravvive contrattacca; se muore, l’attaccante ne prende il posto. Gli scudi assorbono i danni. Dopo l’attacco la creatura è avvizzita."], ["magie", "Maledizioni e trappole", "Le maledizioni si giocano nel proprio turno. Le trappole restano in mano e si attivano nel turno avversario, se hai il mana."], ["mappa", "Luoghi ed eventi", "Villaggio, Cimitero, Rovine, Santuario, Jungla, Colosseo, Statua, Mercato e Circolo Rituale nascondono eventi con due scelte. La Desolazione è vuota."], ["mostrissimi", "Mostrissimi", "Sacrifica le creature richieste su un Altare o un Circolo Rituale: lì potrai evocare il Mostrissimo, al massimo uno per turno."], ["artefatto", "L’Artefatto", "Costa 0 e si lega a una tua creatura già in campo. Se quella muore, torna in mano e costa 3 in più."]];
  var TIPI = [["regole", "Regole"], ["", "Tutte"], ["mostro", "Mostri"], ["maledizione", "Maledizioni"], ["trappola", "Trappole"], ["artefatto", "Artefatto"], ["mostrissimo", "Mostrissimi"]];
  var COLORI = { white: "Bianco", red: "Rosso", black: "Nero", blue: "Blu", green: "Verde", yellow: "Giallo", colorless: "Incolore" };
  var tipo = "regole", box;

  function el(tag, classe, testo) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (testo !== undefined) n.textContent = testo;
    return n;
  }
  function carte() {
    var tutte = [].concat(
      typeof ALL_CARDS !== "undefined" ? ALL_CARDS : [],
      typeof MOSTRISSIMI !== "undefined" ? MOSTRISSIMI.map(function (m) { return Object.assign({ type: "mostrissimo" }, m); }) : [],
      typeof ARTIFACT_CARD !== "undefined" ? [ARTIFACT_CARD] : []);
    var visti = {};
    return tutte.filter(function (c) { if (visti[c.name]) return false; visti[c.name] = 1; return TIPI.some(function (t) { return t[0] === c.type; }); })
      .sort(function (a, b) { return (a.type === "mostrissimo") - (b.type === "mostrissimo") || (a.cost || 0) - (b.cost || 0) || a.name.localeCompare(b.name); });
  }
  function disegna() {
    var lista = box.querySelector(".cx-lista"), q = box.querySelector("input").value.trim().toLowerCase(), col = box.querySelector("select").value;
    lista.textContent = "";
    box.querySelectorAll(".cx-tipi button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.t === tipo)); });
    box.querySelector(".cx-cerca").style.display = tipo === "regole" ? "none" : "";
    if (tipo === "regole") {
      var pagina = el("div", "cx-pagina");
      pagina.innerHTML = RIASSUNTO + "<h3>Le regole nel dettaglio</h3>" + DETTAGLI.map(function (d) {
        return '<section id="d-' + d[0] + '"><h4>' + d[1] + "</h4><p>" + d[2] + '</p><a href="#cx-riassunto">↑ Torna al riassunto</a></section>';
      }).join("");
      pagina.onclick = function (e) {
        var a = e.target.closest("a");
        if (!a) return;
        e.preventDefault();
        pagina.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" });
      };
      lista.appendChild(pagina);
      return;
    }
    carte().filter(function (c) {
      return (!tipo || c.type === tipo) && (!col || c.color === col) && (!q || (c.name + " " + (c.effect || "")).toLowerCase().indexOf(q) >= 0);
    }).forEach(function (c) {
      var d = el("div", "cx-carta cx-" + c.type);
      var costo = c.type === "mostrissimo" ? "Sacrifici " + (c.sacrifice || 0) : "Costo " + (c.cost || 0);
      d.append(el("div", "cx-banda", c.type + " · " + costo), el("h4", "", c.name));
      if (c.atk !== undefined) d.appendChild(el("div", "cx-stat", "ATK " + c.atk + "  ·  PV " + c.hp));
      d.append(el("p", "", c.effect || ""), el("small", "", COLORI[c.color] || ""));
      lista.appendChild(d);
    });
    if (!lista.children.length) lista.appendChild(el("p", "cx-vuoto", "Nessuna carta trovata."));
  }
  function chiudi() { if (box) box.remove(); box = null; }
  function apri() {
    chiudi();
    box = el("div"); box.id = "codex";
    box.innerHTML = '<div class="cx-testa"><h2>☥ Codex</h2><button type="button" class="btn cx-chiudi">Chiudi</button></div><div class="cx-tipi"></div>' +
      '<div class="cx-cerca"><input type="search" placeholder="Cerca per nome o effetto" aria-label="Cerca"><select aria-label="Colore"><option value="">Tutti i colori</option></select></div><div class="cx-lista"></div>';
    TIPI.forEach(function (t) {
      var b = el("button", "btn", t[1]); b.type = "button"; b.dataset.t = t[0];
      b.onclick = function () { tipo = t[0]; disegna(); };
      box.querySelector(".cx-tipi").appendChild(b);
    });
    Object.keys(COLORI).forEach(function (k) { var o = el("option", "", COLORI[k]); o.value = k; box.querySelector("select").appendChild(o); });
    box.querySelector(".cx-chiudi").onclick = chiudi;
    box.querySelector("input").oninput = disegna;
    box.querySelector("select").onchange = disegna;
    document.body.appendChild(box);
    disegna();
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") chiudi(); });

  var tasto = Array.prototype.find.call(document.querySelectorAll(".home-card"), function (c) { return /Codex/.test(c.textContent); });
  if (tasto) {
    tasto.classList.remove("disabled");
    tasto.setAttribute("role", "button"); tasto.tabIndex = 0;
    tasto.addEventListener("click", apri);
    tasto.addEventListener("keydown", function (e) { if (e.key === "Enter") apri(); });
  }

  var st = document.createElement("style");
  st.textContent =
    "#codex{position:fixed;inset:0;z-index:3500;overflow:auto;padding:14px;background:radial-gradient(ellipse at 50% 30%,#2e2437,#0c0a10 75%);color:#eadfc0}" +
    "#codex>*{max-width:1100px;margin:0 auto 12px}.cx-testa{display:flex;justify-content:space-between;align-items:center}#codex h2{font:800 24px Cinzel,serif;color:#f2cf6b}" +
    ".cx-tipi,.cx-cerca{display:flex;flex-wrap:wrap;gap:6px}#codex .cx-tipi button[aria-pressed=true]{border-color:#2bb3a8;color:#f2cf6b}" +
    "#codex input,#codex select{padding:8px;background:#0b0a10;color:#eadfc0;border:2px solid #6b5522;border-radius:8px}#codex input{flex:1;min-width:160px}" +
    ".cx-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}" +
    ".cx-carta{background:linear-gradient(#ecdcaa,#d3bd7e);color:#3b2a12;border:2px solid #9a7a2e;border-radius:14px;overflow:hidden;padding-bottom:8px}" +
    ".cx-carta h4{font:800 15px Cinzel,serif;margin:8px 10px 4px}.cx-carta p{font:13px/1.4 Inter,sans-serif;margin:4px 10px}.cx-carta small,.cx-stat{display:block;margin:0 10px;font:600 12px Inter,sans-serif;color:#6a1010}" +
    ".cx-banda{padding:5px 10px;font:800 10px Cinzel,serif;text-transform:uppercase;background:#546e7a;color:#fff}.cx-mostro .cx-banda{background:#14766c}.cx-maledizione .cx-banda{background:#76327f}.cx-trappola .cx-banda{background:#9a5510}.cx-artefatto .cx-banda{background:#7d6314}.cx-mostrissimo .cx-banda{background:#a34a1d}" +
    ".cx-pagina{grid-column:1/-1;max-width:680px;margin:0 auto;padding:6px 18px 18px;background:linear-gradient(#ecdcaa,#d3bd7e);color:#3b2a12;border:2px solid #9a7a2e;border-radius:18px;font:15px/1.65 Inter,sans-serif}.cx-pagina h3{font:800 19px Cinzel,serif;color:#6a1010;margin:16px 0 8px}.cx-pagina p{margin:0 0 10px}.cx-pagina h4{font:800 15px Cinzel,serif;margin:14px 0 4px}.cx-pagina a{color:#0f5f58;font-weight:600}.cx-esempio{max-width:250px;margin:0 auto 10px;line-height:1.3}.cx-vuoto{color:#a09578}";
  document.head.appendChild(st);
})();
