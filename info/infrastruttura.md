# Infrastruttura – Battle for Penumbra

Aggiornato: 1 gennaio 2027. GitHub, Supabase e Cloudflare usano l'email battle4pen@gmail.com.

## Repository
- github.com/giocondo4/B4P (fork di frazecc/battle4penumbra, ora archiviato).
- `main` = sito vero; `versione-2.5` = copia di salvataggio. Gli altri rami sono vecchi.

## Supabase (hvkrelczhrntnvxksiee, eu-central-1)
- Login email, "Confirm email" spento, password minima 6.
- Tabella `public.games`: id, owner, participants, status, state, updated_at.
- Migrazione `chiudi_accesso_games`: leggono e modificano solo utenti autenticati proprietari o partecipanti; inserisce solo il proprietario. L'email attesa è `nome@test.local`.
- Per tornare alle regole aperte: policy di select, insert e update per tutti con condizione `true`.

## Cloudflare (Workers, progetto `b4p`)
- https://b4p.battle4pen.workers.dev, pubblicato a ogni push su `main`.
- Anti-pausa: `worker/anti-pausa.js`, cron `17 6 * * *`.
- `_headers` impone no-cache; `.assetsignore` esclude info, worker e file di configurazione.
