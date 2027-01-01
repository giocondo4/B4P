# Battle for Penumbra 2.5

Gioco di strategia a turni nel browser, su mappa esagonale: 1 giocatore contro 3 Templi (IA o Caduti).
Online: https://b4p.battle4pen.workers.dev

## Regole in vigore
- Vince chi resta l'ultima entità non Caduta. Chi finisce il turno senza il proprio Artefatto in campo diventa un Caduto.
- Mana: cresce di 1 a turno, massimo 6. Primo passo di ogni creatura gratis, poi 1 mana a passo.
- Ci si muove solo nelle caselle visibili (2 caselle dalle proprie creature e dal proprio Tempio).
- Attacco: si tocca il nemico; la creatura lo raggiunge e colpisce, ma non passando da caselle inesplorate.
- Ognuno ha le proprie caselle esplorate; finire il movimento in una casella nuova ferma la creatura.
- Spirito del Tempio: vita = numero del giro, attacco = giro - 1, massimo 6/6.
- Artefatto: costa 0, poi 3 in più ogni volta che torna in mano.
- Mostrissimi: cinque (sacrifici da 1 a 5, attacco e vita uguali al costo), il mercato ne mostra 3 a caso. A fine turno, con una creatura sull'Altare (conta tra i sacrifici), si evoca sull'Altare o sul proprio Tempio. Si può sacrificare anche chi porta l'Artefatto, che torna in mano.
- Teletrasporto automatico, con uscita a caso.
- Caduti e Cadutissimo.
- Spenti: carte, buste iniziali, eventi e tessere evento.

## Mappa
- Templi fissi: Cielo (-6,4), Luna (-2,-4), Guerra (2,4), Acqua (6,-4). Altare al centro (0,0).
- Montagne invalicabili, 3 Portali, 1–2 Circoli rituali.

## Accesso, salvataggio e interfaccia
- Si scrive solo il nome (es. `fra` diventa `fra@test.local`).
- Frasi di gioco da mantenere: "Riconosco questa presenza… sei tu?" (Sono io / Non sono io), "RIPRENDO le mie spoglie", "ABBANDONO quel frammento e ne impianto un altro".
- La partita si salva durante il gioco, con uno stato unico per partita (pensato anche per un futuro giocatore contro giocatore).
- Creature sulla mappa: mini-carta senza nome, attacco a sinistra, vita a destra. Il "?" non svela cosa c'è sotto.

## Preferenze di Francesco
- Niente guide o file su Supabase se non servono davvero.
- Ogni consegna in una cartella nuova con data e ora; una consegna fatta non si modifica.
- A ogni consegna si aggiornano versione e documenti, così una chat nuova capisce tutto senza la cronologia.

## Com'è fatto
Sito statico (HTML, CSS, JavaScript), senza compilazione.

| File | Contenuto |
|---|---|
| `index.html` | pagina e finestre del gioco |
| `js/data.js` | mappa, carte, eventi |
| `js/game.js` | motore (non si modifica: si estende con i moduli) |
| `js/map.js`, `js/app.js`, `js/auth.js` | mappa, interfaccia, accesso e salvataggi |
| `js/grafica.js`, `js/egitto.js`, `js/dialoghi.js` + `css/` | aspetto, impaginazione, messaggi |
| `js/config.js` | chiave pubblica Supabase, **numero di versione**, elenco moduli |
| `js/danni.js` | correzioni ai danni |
| `js/ia.js` | intelligenza artificiale (tabella punti in cima) |
| `js/effetti.js`, `js/codex.js` | animazioni e suoni, regole in gioco |
| `js/esplorazione.js` | esplorazione per giocatore, movimento solo dove si vede |
| `js/interfaccia.js` | avvisi e impaginazione su telefono |
| `js/regole.js` | regole che estendono il motore |
| `worker/anti-pausa.js` | evita che il database vada in pausa |

## Documenti
`info/passaggio-di-consegne.md` (da leggere per primo), `info/roadmap.md`, `info/infrastruttura.md`.
