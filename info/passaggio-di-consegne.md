# Passaggio di consegne – Battle for Penumbra 2.1

31 dicembre 2026

## Chi e come
- Francesco non sa programmare: mai chiedergli modifiche a mano; i push li fa Claude con il connettore GitHub.
- Risposte in italiano, brevi, senza termini tecnici inutili, un passo alla volta.
- Dire sempre se una cosa è online, in anteprima o solo preparata, e se è stata provata (simulazione o browser).
- Novità prima sul ramo `anteprima`; su `main` solo quando scrive "pubblica".
- A ogni pubblicazione: aumentare la versione, aggiornare `info/roadmap.md`, controllare i file online.
- Niente pull request. Prima di toccare Supabase: spiegare impatto e ritorno indietro, e aspettare il sì.
- Giocatore e IA rispettano le stesse regole, nebbia compresa.
- File consegnati in una cartella con data e ora di creazione.

## Stato
Online la **2.1.1** (`main`), pubblicata il 31 dicembre 2026 (dettagli in `info/roadmap.md`). Copia della 2.0 nel ramo `versione-2.0`: non modificarlo.
La 2.0 è la base da cui "iniziare a costruire veramente".

## Dove stanno le cose
- GitHub `giocondo4/B4P`. Cloudflare Workers `b4p` (pubblica a ogni push su `main`). Supabase `hvkrelczhrntnvxksiee`.
- Struttura dei file: `readme.md`.

## Come provare
- Simulazioni in Node caricando `data, game, danni, ia, regole-spente, esplorazione, regole-nuove, attacco`; browser con Playwright su un server locale.
- Gli script di prova restano nella vecchia chat: vanno ricreati.
- Il sito vero non è raggiungibile dall'ambiente di prova: la pubblicazione si controlla dalle distribuzioni di Cloudflare.

## Cose da sapere
- `git push` dal computer di prova non funziona: si usa il connettore, poi si confronta con `git diff`.
- `js/app.js` ha ancora la costante `051`: la versione vera è `PENUMBRA_VERSIONE` in `js/config.js`.
- Nelle simulazioni tra sole IA le partite restano lunghe: con 4 Templi attivi ne finiscono circa 2 su 10 entro 100 giri.
- Con finestra bassa il PC usa l'impaginazione da telefono.
- Il ramo `grafica` è superato (si può cancellare a mano da GitHub, non serve).

## Prossimi temi
1. Partite di prova: durano il giusto? si arriva a una fine?
2. Nuove carte.
3. Nuovi eventi delle caselle.
4. Spazio vuoto sotto la mappa sul telefono.
