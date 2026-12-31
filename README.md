# Kimin Casusu Buuu?

Aynı odadaki 3-8 arkadaş için Türkçe casus oyunu. Herkes kendi telefonundan katılır.

- `public/data.js`: yerler, roller, ipucu soruları (yer değiştirmek için burası)
- `public/art.js`: çizimler
- `public/app.js`, `public/style.css`: ekranlar
- `src/game.js`: kurallar, `src/worker.js`: canlı odalar (Cloudflare Durable Object)

`npm install`, `npm run dev` ile dene; `npm test` kuralları sınar; `npm run deploy` yayınlar.
