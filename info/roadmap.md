# Roadmap – Battle for Penumbra

Aggiornato: 26 dicembre 2026 (versione v052)

## Fatto e pubblicato su `main`
- Porting su giocondo4 (GitHub, Supabase, Cloudflare).
- Grafica "Egitto", layout 3 colonne, zoom.
- Telefono: verticale e orizzontale, tasto Info, lente per lo zoom.
- Finestre di gioco con bende di mummia.
- Animazioni e suoni (`js/effetti.js`), spenti da Anti-epilessia / Audio.
- Codex (`js/codex.js`): regole a racconto e carte.
- Sicurezza Supabase e anti-pausa.
- Correzione IA (`js/ia.js`): libera il Tempio, evoca ed esplora.
- Correzione danni (`js/danni.js`): magie, trappole ed effetti di danno ora funzionano.
- Vecchio setup spento (confermato da Francesco): sito e database eliminati, repo frazecc archiviato.

## Da fare (nulla di urgente)
1. Rifinitura dei dialoghi.
2. Rileggere le regole del Codex giocando.
3. IA: valutare se farla attaccare anche subito dopo essersi avvicinata.
4. Far provare il gioco a un amico.

## Regole di lavoro
- Le novità si mostrano prima (immagini o ramo `anteprima`), poi si pubblicano su `main` con l'ok.
- Prima di toccare Supabase: spiegare impatto e rollback e aspettare il sì.
- File consegnati in una cartella con data e ora. Nessuna modifica manuale per Francesco.
- Niente pull request.
