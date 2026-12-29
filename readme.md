# Battle for Penumbra 2.0

Gioco di strategia a turni nel browser, su mappa esagonale: 1 giocatore contro 3 Templi (IA o Caduti).
Online: https://b4p.battle4pen.workers.dev

## Regole in vigore
- Vince chi resta l'ultima entità non Caduta. Chi finisce il turno senza il proprio Artefatto in campo diventa un Caduto.
- Mana: cresce di 1 a turno. Primo passo di ogni creatura gratis, poi 1 mana a passo.
- Ci si muove solo nelle caselle visibili (2 caselle dalle proprie creature e dal proprio Tempio).
- Attacco: si tocca il nemico; la creatura lo raggiunge e colpisce.
- Ognuno ha le proprie caselle esplorate; finire il movimento in una casella nuova ferma la creatura.
- Unica creatura evocabile: lo Spirito del Tempio. Restano Artefatto, Portali, Caduti e Cadutissimo.
- Spenti, in attesa di nuove regole: carte, buste iniziali, eventi delle caselle.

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
| `js/regole-spente.js` | spegne carte, buste ed eventi |
| `js/esplorazione.js` | esplorazione per giocatore, movimento solo dove si vede |
| `js/interfaccia.js` | avvisi e impaginazione su telefono |
| `worker/anti-pausa.js` | evita che il database vada in pausa |

## Documenti
`info/passaggio-di-consegne.md` (da leggere per primo), `info/roadmap.md`, `info/infrastruttura.md`.
`info/dialoghi.md` e `info/tessere_e_mazzi_eventi.md` descrivono parti precedenti alla 2.0: utili per ridisegnare.
