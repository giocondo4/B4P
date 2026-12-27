# Come si fanno le prove (anteprime)

- `main` = sito vero: https://b4p.battle4pen.workers.dev
- Ogni modifica nuova si prova prima su un ramo separato (per ora `anteprima`), che Cloudflare dovrebbe pubblicare come anteprima, senza toccare il sito vero.
- Quando la prova va bene, il ramo viene unito a `main`.
- Per annullare una modifica pubblicata: si toglie da `index.html` il collegamento al file nuovo (o si ripristina il commit precedente).

Nota: `B4P` e' nata come fork del vecchio repo (frazecc/battle4penumbra). Le richieste di unione (pull request) vanno create verso `giocondo4/B4P`, MAI verso `frazecc/battle4penumbra`.
