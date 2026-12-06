# Infrastruttura – Battle for Penumbra

Aggiornato: 6 dicembre 2026 (grafica "Egitto" pubblicata)

## Account

GitHub, Supabase e Cloudflare usano tutti l'email battle4pen@gmail.com ("giocondo4" è solo il nome dell'account GitHub).

## Repository

- Nuova: github.com/giocondo4/B4P (nata come fork di frazecc/battle4penumbra, con tutta la storia dei commit).
- Vecchia: github.com/frazecc/battle4penumbra, lasciata intatta.
- ATTENZIONE: essendo un fork, GitHub propone di creare le richieste di unione (pull request) verso il vecchio repo. Vanno fatte verso giocondo4/B4P. Per ora si pubblica con commit diretti.

## Supabase (nuovo progetto)

- Riferimento progetto: hvkrelczhrntnvxksiee, regione eu-central-1.
- URL: https://hvkrelczhrntnvxksiee.supabase.co
- Login: Authentication → Email, "Confirm email" spento, password minima 6 caratteri.
- Tabella `public.games`: id (uuid, default gen_random_uuid()), owner (text), participants (text[], default vuoto), status (text, default 'active'), state (jsonb), updated_at (timestamptz, default now()).
- RLS attivo con 3 policy aperte a tutti (lettura, inserimento, aggiornamento), identiche al vecchio progetto. Nessuna policy di cancellazione: il gioco segna le partite come 'abandoned'.
- Permessi di tabella: nei progetti Supabase nuovi le tabelle create via SQL NON sono accessibili dal sito finché non si concedono. Eseguito: `grant select, insert, update on public.games to anon, authenticated;` e `grant all on public.games to service_role;`. Senza, ogni richiesta a `games` dava errore 403. Vale anche per eventuali tabelle future.
- Il gioco salva la partita su `games` solo dalla fase di combattimento in poi (non durante il draft).
- Vecchio progetto (wexjvcchvximjixzoonx): intatto, con 42 partite; gli utenti non sono stati migrati.

## Cloudflare (Workers con file statici)

- Progetto: `b4p`, collegato alla repo giocondo4/B4P. Ogni push su main pubblica in automatico: https://b4p.battle4pen.workers.dev
- I rami diversi da main (es. `grafica`) producono un'anteprima: Previews Base → "Builds for Preview branches" attivo, comando `npx wrangler preview`. Per funzionare serve il blocco `"previews": {}` in `wrangler.jsonc`.
- Build command vuoto, deploy command `npx wrangler deploy`.
- `wrangler.jsonc` pubblica la radice della repo (`"directory": "."`); `.assetsignore` esclude wrangler.jsonc, readme.md e la cartella info.
- `_headers` impone `Cache-Control: no-cache` su index.html, js/ e css/: il browser ricontrolla sempre i file. Quando si cambia un file grafico conviene comunque aumentare il numero `?v=` in index.html.
- Il vecchio sito è battle4penumbra.pages.dev (altro account), lasciato intatto.

## Grafica (sovrapposta al gioco, il motore non è stato toccato)

File: `css/grafica.css`, `js/grafica.js` (stemmi, montagne, pedine, pannelli) e `css/egitto.css`, `js/egitto.js` (tema "antico Egitto maledetto" e layout). Tutti si possono togliere da `index.html` per tornare al look di prima.

- Stemmi: 4 attivi (Cielo, Luna, Guerra, Acqua, legati ai 4 templi) + 6 di riserva (Fuoco, Foresta, Fulmine, Sole, Ombra, Terra) in `window.PENUMBRA_EMBLEMS`.
- Contenitore: sugli schermi orizzontali larghi (almeno 920x520) il sito si disegna in uno spazio 1366x768, ingrandito o ridotto in proporzione; la cornice dorata è il bordo reale dello schermo (classe `stage-on` su `<html>`).
- Partita a 3 colonne: sinistra anteprima carta e messaggi "Ho capito", centro nemici in alto + mappa + la tua zona/mano/Termina in basso, destra cronaca e Mostrissimi (cliccabili per lo schermo intero). Pannelli laterali chiudibili.
- Mappa: zoom da 100% a 500% (rotella, pulsanti, scorrevole, pizzico), minimappa sopra il 100%.
- Telefoni e schermi verticali: per ora layout a schede di prima con i soli colori nuovi. DA FARE (fase B): modalità verticale comoda, con la sola colonna centrale e i pannelli laterali apribili con un clic.
- Il numero di versione resta v051 perché `app.js` non è stato toccato.

## Modifiche fatte durante il porting (rispetto a v051)

- `config.js`: nuovo Supabase, password minima 6.
- `auth.js`: salvataggio alleggerito (riga partita ricordata, niente download di tutte le partite attive, salvataggi non paralleli), messaggi di errore di rete più chiari.
- `index.html`: libreria Supabase bloccata alla versione 2.119.2, password minima 6 nel modulo di registrazione, collegamento ai file grafici.
- Rimossi i residui del modello Vite (`src/`, `package.json`, `package-lock.json`).

## Da sapere / possibili miglioramenti futuri

- Le policy aperte permettono a chiunque abbia la chiave pubblica di leggere o modificare tutte le partite. Per blindarle serve una policy per utente autenticato e una modifica al codice.
- I documenti `situazione attuale.md` e `tessere_e_mazzi_eventi.md` sono fermi a v042 e v040.
