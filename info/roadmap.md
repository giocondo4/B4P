# Roadmap – Battle for Penumbra

Aggiornato: dicembre 2026

## Situazione attuale

- **Sito vero:** https://b4p.battle4pen.workers.dev (ramo `main` di giocondo4/B4P). Si aggiorna da solo a ogni modifica su GitHub.
- **Funziona:** registrazione e login, draft, partita contro IA con salvataggio nel nuovo Supabase, grafica "Egitto" su tutte le schermate, layout a 3 colonne dentro il contenitore 1366x768, zoom 100%-500%, filtro dei dialoghi con l'opzione "Leggi ogni singolo log".
- **Scritto ma NON pubblicato:** la modalità per schermi verticali e telefoni (solo colonna centrale, anteprima e cronaca come cassetti). Il collaudo è a metà e il codice sta solo nel mio spazio di lavoro, non è ancora salvato su GitHub.
- **Ramo `grafica` (anteprime):** indietro rispetto a `main`, da riallineare prima di ogni nuova prova.
- **Vecchio setup:** intatto (repo frazecc, Supabase vecchio con 42 partite, sito battle4penumbra.pages.dev).
- **Non ancora verificato dal vivo da te:** il gioco vero con carte e attacchi nel nuovo stile, e il filtro dei dialoghi. Finora li ho provati solo con test automatici in un browser mio.
- **Versione mostrata:** ancora v051.

## Già fatto

### Porting su nuovo account
- [x] Repo copiata su GitHub (giocondo4/B4P), con tutta la storia.
- [x] Nuovo progetto Supabase con tabella `games`, policy e permessi (il 403 era dovuto ai permessi mancanti).
- [x] Sito su Cloudflare (Workers, progetto `b4p`) con pubblicazione automatica.
- [x] Miglioramenti al codice: salvataggio alleggerito, messaggi di errore di rete chiari, libreria Supabase bloccata a una versione, password minima 6.
- [x] Sistema di anteprime sicure (ramo `grafica`) e file `_headers` per non tenere copie vecchie in cache.

### Grafica
- [x] 4 stemmi dei templi (Cielo, Luna, Guerra, Acqua) + 6 di riserva.
- [x] Montagne a doppia cima, pedine con lo stemma, carte con banda del tipo.
- [x] Stile "antico Egitto maledetto": login, home, impostazioni, draft, partita, finestre.
- [x] Contenitore 1366x768 in proporzione (cornice = bordo reale dello schermo).
- [x] Partita a 3 colonne: nemici in alto, anteprima carta e messaggi a sinistra, cronaca e Mostrissimi a destra (cliccabili per lo schermo intero).
- [x] Zoom 100%-500% con minimappa.

### Dialoghi
- [x] Inventario completo (187 punti che creano messaggi) in `Inventario_dialoghi.md`.
- [x] Filtro: 62 → 2 finestre in una partita di prova; opzione "Leggi ogni singolo log (debug)".
- [x] "Sei pronto?" spostato alla fine del draft; testi del Tempio riscritti; avvisi del browser sostituiti.
- [x] Documentazione in `info/` (infrastruttura, dialoghi, anteprime).

## Prossimi passi

Ogni passo è breve e finisce con un tuo feedback. Io non vado avanti al passo successivo senza il tuo via.

| Passo | Cosa faccio io | Cosa controlli tu |
|---|---|---|
| **1.1** Mettere in salvo la modalità verticale | Riallineo `grafica` a `main`, finisco il collaudo (telefono verticale e orizzontale, tablet), salvo il codice su `grafica` | Niente: ti dico solo se è pronto |
| **1.2** Prova della modalità verticale | Ti do l'indirizzo di anteprima | Aprilo da telefono (o con la finestra del browser stretta) e dimmi cosa non va |
| **1.3** Correzioni | Sistemo ciò che segnali (tocco sulle carte, anteprima carta al tocco, finestre di scelta) | Una seconda occhiata |
| **1.4** Pubblicazione | Unisco su `main` e verifico | Ricarica con Ctrl+Shift+R |
| **2.1** Giro di prova dei dialoghi | Niente | Giochi una partita e segnali 3 cose: un messaggio di troppo, uno che manca, uno che non capisci |
| **2.2** Regolazione dei filtri | Sposto i messaggi di categoria e riscrivo i testi | Una nuova partita |
| **3.1** Finestre di gioco nello stile | Evento, trappola, scelta carta, teletrasporto, fine partita (vittoria/sconfitta) | Dici se ti piacciono |
| **3.2** Codex | Riattivo e disegno la pagina Codex (oggi disattivata) | Idem |
| **3.3** Animazioni e suoni | Numeri di danno che salgono, carte che volano in campo, suoni base con interruttore | Idem |
| **4.1** Versione e rifiniture | Porto il numero di versione a v052 e aggiorno i documenti vecchi in `info/` | Niente |
| **4.2** Sicurezza | Policy per utente su Supabase (oggi chiunque con la chiave può leggere o modificare tutte le partite) | Conferma prima, rischio medio |
| **4.3** Anti-pausa | Evitare che Supabase gratuito vada in pausa per inattività | Niente |
| **5.1** Spegnere il vecchio | Dopo qualche giorno di uso: ti guido a spegnere repo, Pages e Supabase vecchi, salvando prima le 42 partite se vuoi | Tua conferma esplicita |

## Regole di lavoro
- Ogni novità si prova prima su anteprima, poi si pubblica su `main`.
- Prima di ogni modifica a Supabase (schema, policy, dati) ti avviso con impatto e piano di rollback e aspetto il tuo sì.
- Consegne di file in una cartella con data e ora.
- Faccio io i salvataggi su GitHub: non devi modificare file a mano.
