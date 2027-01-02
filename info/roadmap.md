# Roadmap – Battle for Penumbra

Aggiornato: 1 gennaio 2027 (versione 2.7.0)

## Base
La 2.5.0 è la base (ramo `versione-2.5`).

## 2.6.0 – eventi delle caselle (`js/eventi.js`)
- Neutro (6 su 10), bonus +1 attacco o +1 vita (3 su 10), sfida di forza 4-10 (1 su 10).
- Si vedono stando accanto; le caselle esplorate restano scoperte (se in vista). Scattano a fine turno, una volta sola.
- Sfida: superata se attacco + vita raggiunge la forza; premio provvisorio +2/+2, altrimenti -1 vita.
- Massimo sempre 6/6. I Caduti non attivano eventi.

## 2.7.0
- Elenco unico degli eventi in `js/eventi.js` (CATALOGO): mappa, pagina "Eventi" del Codex e scelta dell'IA partono da lì. Ogni nuovo evento va aggiunto solo lì; se non cambia attacco o vita, serve insegnare all'IA quanto vale.
- L'IA sceglie le caselle guardando gli eventi che conosce.

## Da fare
- Decidere la ricompensa vera delle sfide.
