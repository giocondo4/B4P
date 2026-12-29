# Roadmap – Battle for Penumbra

Aggiornato: 29 dicembre 2026 (versione v064)

## Fatto e pubblicato su `main`
- Porting su giocondo4 (GitHub, Supabase, Cloudflare).
- Grafica "Egitto", layout 3 colonne, zoom.
- Telefono: verticale e orizzontale, tasto Info, lente per lo zoom.
- Finestre di gioco con bende di mummia.
- Animazioni e suoni (`js/effetti.js`), spenti da Anti-epilessia / Audio.
- Sicurezza Supabase e anti-pausa.
- Correzione danni (`js/danni.js`): magie, trappole ed effetti di danno ora funzionano.
- IA a punti (`js/ia.js`) con tre caratteri: equilibrato, aggressivo, prudente.
- Vecchio setup spento (confermato da Francesco): sito e database eliminati, repo frazecc archiviato.
- v054: l'IA rispetta la nebbia di guerra e usa bene le maledizioni.
- v055: il giocatore non può scegliere creature nascoste dalla nebbia.
- v056: l'IA attacca i Caduti quando serve; numero di versione corretto ovunque.
- v057: carte disattivate per tutti (resta l'Artefatto), in attesa di rivedere la meccanica (`js/prova.js`).
- v058: tolta la scelta delle buste a inizio partita; sul telefono in verticale la mappa non scatta più quando compare "Annulla".
- v059: sul telefono in verticale la mappa non cambia più misura quando l'Artefatto lascia la mano.
- v060: tolti i messaggi del draft e gli eventi delle caselle (in attesa di rivederli).
- v061: ogni giocatore ha le proprie caselle esplorate (`js/esplorazione.js`). I Caduti non le usano: inseguono chi vedono entro 2 caselle, altrimenti vagano.
- v062: ci si muove solo nelle caselle visibili (niente più "buco" che rivela nemici nascosti); Codex riscritto con le sole regole in vigore.
- v063: meno avvisi sopra la mappa; in orizzontale la conferma del movimento è una striscia in fondo.
- v064: teletrasporto, conferma movimento e avvisi brevi stanno sotto la mappa; tolto "Hai scoperto".

## Da decidere
- Nuova meccanica delle carte.
- Nuovi eventi delle caselle.
- Spazio vuoto sotto la mappa sul telefono, a carte spente: si può dare alla mappa.
- PC con finestra bassa: mostra l'impaginazione da telefono.

## Da fare (nulla di urgente)
1. Provare i tre caratteri e ritoccare i punti.
2. Rifinitura dei dialoghi.
3. Rileggere le regole del Codex giocando.
4. Far provare il gioco a un amico.

## Regole di lavoro
- Le novità si mostrano prima (immagini o ramo `anteprima`), poi si pubblicano su `main` con l'ok.
- Prima di toccare Supabase: spiegare impatto e rollback e aspettare il sì.
- File consegnati in una cartella con data e ora. Nessuna modifica manuale per Francesco.
- Niente pull request.
