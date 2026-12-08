# Plán

Cílový stroj: AMD Radeon 680M (integrovaná), Ryzen 7 7735HS, displej notebooku 1920×1200 při 125 % (logicky 1536×960), Chrome, 60 FPS.
Přednost má plynulost na tomto stroji, potom vzhled.

## Kroky
1. Testovací úsek 10 × 10 m: sekání, kolize s listím, základní světlo, pochodně, FPS počítadlo.
2. **Stop, zpětná vazba k sekání.**
3. Džungle a chrám (styl Palenque / Tikal; z `main.png` jen barvy, světlo, nálada).
4. Objemová mlha, doladění, aspoň 5 kol kontroly kvality.

## Technika
- Three.js + Vite, bez externích assetů, textury generované v canvasu.
- List = jedna instance (`InstancedMesh`) s vlastní geometrií, bez alfa textur (méně overdraw).
- Zásah: dráha čepele se promítne do obrazovky a testuje proti listům v dosahu, po podkrocích.
- Kolize: hustota nesekaných listů a stonků ve válci kolem hráče.

## Hlavní rizika
| Riziko | Opatření |
|---|---|
| 60 FPS na integrované grafice | snížené interní rozlišení s automatikou, jedny stíny, pochodně bez stínů, bloom v nižším rozlišení |
| Průchod po prosekání působí nespravedlivě (neviditelný zbytek listí) | nízké listí neblokuje, práh hustoty v `config.js`, hustota vidět v ladicím výpisu |
| Zásah neodpovídá obrazu | test běží v prostoru obrazovky nad stejnou geometrií čepele, kterou hráč vidí |
| Procedurální listí a ruka vypadají uměle | po dvou slabých kolech navrhnu konkrétní CC0 asset |
| Objemová mlha je drahá | levný průchod v polovičním rozlišení, až v kroku 4 |
