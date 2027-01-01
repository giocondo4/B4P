# Passaggio di consegne – Battle for Penumbra 2.5

1 gennaio 2027

## Chi e come
- Francesco non sa programmare: mai chiedergli modifiche a mano; i push li fa Claude con il connettore GitHub.
- Risposte in italiano, brevi, senza termini tecnici inutili, un passo alla volta.
- Dire sempre se una cosa è online o solo preparata, e se è stata provata (simulazione o browser).
- Pubblicare direttamente su `main` senza chiedere. Niente anteprima né lavori di grafica.
- A ogni pubblicazione: aumentare la versione, aggiornare `info/roadmap.md`, controllare i file online.
- Niente pull request. Prima di toccare Supabase: spiegare impatto e ritorno indietro, e aspettare il sì.
- Giocatore e IA rispettano le stesse regole, nebbia compresa.
- File consegnati in una cartella con data e ora di creazione.

## Stato
Online la **2.5.0** (`main`). È la nuova base: copia nel ramo `versione-2.5`, da non modificare. Nessun lavoro in sospeso.

## Dove stanno le cose
- GitHub `giocondo4/B4P`. Cloudflare Workers `b4p` (pubblica a ogni push su `main`). Supabase `hvkrelczhrntnvxksiee`.
- Regole e struttura dei file: `readme.md`.

## Come provare
- Simulazioni in Node caricando `data, game, danni, ia, esplorazione, regole`; browser con Playwright su un server locale.
- Gli script di prova vanno ricreati in ogni chat.
- Il sito vero non è raggiungibile dall'ambiente di prova: la pubblicazione si controlla dalle distribuzioni di Cloudflare.

## Cose da sapere
- `git push` dal computer di prova non funziona: si usa il connettore, poi si confronta con `git diff`.
- `js/app.js` ha ancora la costante `051`: la versione vera è `PENUMBRA_VERSIONE` in `js/config.js`.
- Nelle simulazioni tra sole IA molte partite restano lunghe (oltre 100 giri).
- Con finestra bassa il PC usa l'impaginazione da telefono.
- I rami `grafica`, `anteprima` e `versione-2.0` sono vecchi e non si usano.
