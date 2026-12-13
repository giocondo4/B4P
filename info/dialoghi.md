# Dialoghi e messaggi "Ho capito"

Aggiornato: 9 dicembre 2026

## Come funziona
- Il motore di gioco (`js/game.js`) scrive ogni evento in cronaca e ogni riga di cronaca apre una finestra "Ho capito" (187 punti nel codice). Il motore non è stato modificato.
- `js/dialoghi.js` (+ `css/dialoghi.css`) si mette in mezzo e decide cosa mostrare al giocatore.
- Impostazioni (ingranaggio) → **Leggi ogni singolo log (debug)**: se acceso tutto torna come prima (ogni messaggio, con orario). Spento di default.

## Regole in modalità normale (spenta l'opzione)
| Tipo di messaggio | Finestra "Ho capito" | Cronaca |
|---|---|---|
| Tecnici / debug (`[AI]`, riepiloghi, "sta pensando", `manaSx=`, `[CADUTO]`…) | no | nascosti |
| Draft: scelte (anche tue) | no | nascosti |
| Turno (`--- Turno N ---`) | avviso breve ("Tocca a te — turno N", "Turno N · nome") | visibile, senza trattini |
| "X termina il turno" | no | solo se è il giocatore |
| Esagono scoperto (x,y) | no (resta la finestra "Esplorazione") | nascosto |
| Spirito del Tempio automatico | no | solo del giocatore, con testo riscritto |
| Errori e suggerimenti ("Mana insufficiente"…) | avviso breve rosso | visibili |
| Effetti minori (+1 PV, scudi…) | no | solo se visibili o del giocatore |
| Eventi di gioco | solo se del giocatore o visibili (nebbia di guerra) | idem |
| Messaggi globali (vittoria, caduta di un tempio, nebbia rimossa) | sì | visibili |
| Finestre di scelta e fine partita | sì, invariate | - |

- Draft: "Sei pronto?" compare una sola volta, insieme a "…e così, nuovamente, comincia!", alla fine del draft. "Le altre entità stanno ancora valutando…" è tolto.
- Nei messaggi non c'è più orario né etichetta del giocatore di turno.
- Gli avvisi del browser (`alert`) sono sostituiti da una finestra del gioco.

## Come decide cosa vedi (nebbia di guerra)
Cerca nel testo una coordinata (q,r) e controlla se è visibile; altrimenti cerca il nome di una creatura (della sola entità che agisce, se il messaggio inizia col suo nome) e controlla se la sua casella è visibile. Se non capisce, nasconde.

## Da migliorare
- Se una creatura ha lo stesso nome di una creatura avversaria e una delle due è visibile, il messaggio può comparire o sparire per errore. In dubbio accendere "Leggi ogni singolo log".
- Gli eventi (una finestra di scelta + più righe di cronaca) vanno verificati in partita.
- `prompt()` di esporta/importa codice partita non è raggiungibile (i pulsanti non esistono) e non è stato sostituito.
- Le regole sono le espressioni regolari in `RE` dentro `js/dialoghi.js`: per spostare un messaggio da una categoria all'altra basta modificare lì.
