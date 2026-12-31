// Codex: le regole in vigore. Carte ed eventi sono spenti (la vecchia versione con le carte è nella storia di git).
(function () {
  "use strict";
  var SEZIONI = [
    ["Come si vince", "Vince chi resta l’ultima entità non Caduta. Se alla fine del tuo turno il tuo <b>Artefatto</b> non è sul campo, diventi un Caduto."],
    ["Turno e mana", "A ogni tuo turno il mana massimo cresce di 1, fino a un massimo di 6, e si ricarica. Le tue creature avvizzite si risvegliano."],
    ["Spirito del Tempio", "È la tua creatura e cresce col passare dei giri: vita pari al numero del giro, attacco di 1 in meno (al terzo giro: 2 attacco, 3 vita), fino a un massimo di 6/6. Compare sul tuo Tempio all’inizio del turno. Se il Tempio è occupato da una tua creatura, puoi scegliere se sacrificarla per lo Spirito. Se c’è un nemico, o chi porta l’Artefatto, non compare."],
    ["L’Artefatto", "Costa 0 e si lega a una tua creatura. Se chi lo porta muore, torna in mano e costa 3 mana in più."],
    ["Muoversi", "Per ogni creatura il primo passo del turno è gratis, ogni altro passo costa 1 mana. Ti muovi solo nelle caselle che vedi. Non si attraversano le Montagne né le altre creature. Una casella non ancora esplorata può essere solo l’ultima del movimento."],
    ["Avvizzimento", "Chi finisce il movimento in una casella che non hai ancora esplorato diventa avvizzito: per quel turno non si muove e non attacca più."],
    ["Combattere", "Per attaccare tocca un nemico: la creatura lo raggiunge e lo colpisce, se il mana basta. Il primo passo (o l’attacco da accanto) del turno è gratis, poi si paga mana. Il nemico perde vita pari al tuo attacco: se sopravvive contrattacca, se muore prendi il suo posto. Dopo l’attacco la creatura è avvizzita."],
    ["Nebbia di guerra", "Vedi fino a 2 caselle di distanza dalle tue creature e dal tuo Tempio. Il resto è nero, anche se ci sei già stato."],
    ["Esplorare", "Una casella è <b>esplorata</b> quando una tua creatura ci finisce il turno. Ognuno ha le sue: quelle degli avversari non valgono per te. Le caselle in vista ma non esplorate mostrano un “?”."],
    ["Portali", "Se finisci il turno su un portale, la creatura passa subito a un altro portale ed esce in una casella accanto, scelta a caso."],
    ["Mostrissimi", "Se finisci il turno con una tua creatura sull’Altare e hai abbastanza creature, puoi fare l’<b>evento sull’Altare</b>: scegli il Mostrissimo, sacrifica le creature indicate sulla carta (quella sull’Altare compresa) ed evocalo sull’Altare o sul tuo Tempio. Se sacrifichi chi porta l’Artefatto, la corona torna in mano e costa 3 mana in più."],
    ["I Caduti", "Se vedono una creatura entro 2 caselle la inseguono e la attaccano, altrimenti vagano a caso. Fanno un solo passo per volta."],
    ["Il Cadutissimo", "Se un Caduto sta sull’Altare al centro (o su un Circolo Rituale scoperto) e tutte le caselle intorno sono occupate da Caduti, tutti i Caduti spariscono e nasce una creatura potentissima, visibile a tutti."]
  ];
  var box;
  function chiudi() { if (box) box.remove(); box = null; }
  function apri() {
    chiudi();
    box = document.createElement("div"); box.id = "codex";
    box.innerHTML = '<div class="cx-testa"><h2>☥ Codex</h2><button type="button" class="btn cx-chiudi">Chiudi</button></div><div class="cx-pagina">' +
      SEZIONI.map(function (s) { return "<h4>" + s[0] + "</h4><p>" + s[1] + "</p>"; }).join("") + "</div>";
    box.querySelector(".cx-chiudi").onclick = chiudi;
    document.body.appendChild(box);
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
    "#codex>*{max-width:680px;margin:0 auto 12px}.cx-testa{display:flex;justify-content:space-between;align-items:center}#codex h2{font:800 24px Cinzel,serif;color:#f2cf6b}" +
    ".cx-pagina{padding:6px 18px 18px;background:linear-gradient(#ecdcaa,#d3bd7e);color:#3b2a12;border:2px solid #9a7a2e;border-radius:18px;font:15px/1.65 Inter,sans-serif}.cx-pagina p{margin:0 0 10px}.cx-pagina h4{font:800 15px Cinzel,serif;color:#6a1010;margin:14px 0 4px}";
  document.head.appendChild(st);
})();
