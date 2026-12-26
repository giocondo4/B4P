# Infrastruttura – Battle for Penumbra

Aggiornato: 26 dicembre 2026. GitHub, Supabase e Cloudflare usano l'email battle4pen@gmail.com.

## Repository
- github.com/giocondo4/B4P (fork di frazecc/battle4penumbra, ora archiviato).
- Ramo di prova: `anteprima`. Il ramo `grafica` è superato.

## Supabase (hvkrelczhrntnvxksiee, eu-central-1)
- Login email, "Confirm email" spento, password minima 6.
- Tabella `public.games`: id, owner, participants, status, state, updated_at.
- Migrazione `chiudi_accesso_games`: leggono e modificano solo utenti autenticati proprietari o partecipanti; inserisce solo il proprietario. L'email attesa è `nome@test.local`.
- Per tornare alle regole aperte: policy di select, insert e update per tutti con condizione `true`.

## Cloudflare (Workers, progetto `b4p`)
- https://b4p.battle4pen.workers.dev, pubblicato a ogni push su `main`.
- Anti-pausa: `worker/anti-pausa.js`, cron `17 6 * * *`.
- `_headers` impone no-cache; `.assetsignore` esclude info, worker e file di configurazione.

## File aggiunti sopra il motore
- `css/grafica.css`, `js/grafica.js`, `css/egitto.css`, `js/egitto.js`, `css/dialoghi.css`, `js/dialoghi.js`.
- `js/danni.js`, `js/ia.js`, `js/effetti.js` e `js/codex.js`, caricati da `js/config.js` (che scrive anche la versione v052).
- Il testo "Partita ripresa" riporta ancora v051 (da `app.js`).
