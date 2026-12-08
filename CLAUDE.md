# CC-Mayan-Test
Three.js (r0.187) + Vite, first-person chrám v džungli. Zadání: `task.md`. S uživatelem česky.

## Stav
Hotová džungle i chrám (kolo 11). Uživatel chce minimum vstupů a testování: pracovat a hodnotit samostatně, neptat se na schválení kroků. Další cíle v `PROGRESS.md` → Známé slabiny.

## Mapa kódu
- `src/config.js` všechny ladicí parametry
- `src/main.js` renderer, ovládání, kolize, smyčka, HUD, `window.game` pro testy
- `src/vegetation.js` porost (instance), pahýly, padání, hustota pro kolize
- `src/machete.js` model, pózy seků, zásah v prostoru obrazovky · `src/hand.js` síť ruky
- `src/temple.js` pyramida a výška podlahy · `src/jungle.js` les a hory · `src/fog.js` mlha, směr slunce
- `src/environment.js` obloha, světla, kámen, stromy · `src/textures.js` procedurální textury · `src/torches.js` oheň

## Příkazy
`npm start` hra · `npm run shots -- N` kontrolní kolo · `npm run stats` statistika · `npm run auto -- N` N cyklů s čistým kontextem (spouští Claude sám na pozadí)

## Pravidla
- Priorita: plynulost na Radeon 680M, displej 1536×790 CSS při 125 %.
- API ověřovat v `node_modules/three` (`THREE.Clock` a `PCFSoftShadowMap` už nepoužívat).
- `ref/` a PNG v kořeni nikdy do gitu (repo je veřejné).
- Po každém kontrolním kole: zápis do `PROGRESS.md`, commit, push.
- Na stroji není Python; skripty psát v Node.

## Šetření tokeny
- Screenshoty číst jen přes `shots/kolo-N/prehled.jpg`, jednotlivé jen při podezření.
- Nečíst celé soubory, když stačí Grep nebo část. Výstupy příkazů zkracovat.
- Dlouhé hodnoty a historie patří do `PROGRESS.md` / `CYCLES.md`, ne sem. Tento soubor držet krátký.
- Na konci cyklu s hotovým zápisem doporučit uživateli `/clear`.

## Cykly
Uživatel dal trvalý souhlas (2026-12-09): práci posouvat sám přes `npm run auto -- 5` na pozadí, po doběhnutí zkontrolovat výsledek a spustit další dávku. Skončit, až slabiny přestanou jít zlepšovat nebo dojde limit.
Cyklus = jeden ucelený úsek práce s jedním cílem. Na začátku zapsat cíl do `CYCLES.md`, na konci: co šlo, co nešlo, kde se zaseklo, co dál.
