# Průběh kol

Renderer: `ANGLE (AMD, AMD Radeon(TM) 680M, Direct3D11)`, hardwarový. Chrome v okně, 1920×1080,
interní rozlišení 80 %. FPS je omezené vsync na 60, rezerva výkonu proto není změřená.

| Kolo | Největší nedostatek | Oprava (ověřená v dalším kole) | FPS | Draw calls | Trojúhelníky |
|---|---|---|---|---|---|
| 1 | Nedalo se prosekat, zůstávaly holé tyče; přepálený obraz | pahýly jdou sekat dál, větší tolerance zásahu, nižší expozice a bloom | 60 (rozlišení kleslo na 60 %; 19 FPS v okně se screenshotem) | 97–128 | 621–622 tis. |
| 2 | Průchod stále nefunguje | blokuje jen porost ve směru pohybu | 60 | 97–128 | 621–622 tis. |
| 3 | Zblízka hráče drží nízké listí, kam čepel nedosáhne | listí pod 0,9 m neblokuje | 60 | 97–128 | 621–622 tis. |
| 4 | Průchod funguje; porost a mačeta příliš tmavé | silnější rozptýlené světlo, méně kovová čepel | 60; při sekání průměr 59,8, nejhorší snímek 34 ms | 97–128 | 621–622 tis. |
| 5 | Ruka vypadá jako párky, listy jsou ploché a hranaté | zatím neopraveno | 60; při sekání průměr 59,7, nejhorší snímek 33 ms | 97–128 | 621–622 tis. |
| 6 | Testovací okno větší než displej notebooku | viewport 1536×790 při 125 %, klávesa F; vzhled beze změny | 60; při sekání 59,9, nejhorší snímek 18 ms | 97–128 | 621–622 tis. |
| 7 | Krok 4: chrám a džungle; sek bez švihu, porost ve vzduchu (zpětná vazba) | stavba hotová, švih se šmouhou a svistem, liány na větvích. Zjištěno: stromy jako lízátka, černé průčelí, ruka zakrývá obraz | 60; při sekání 59,8, nejhorší snímek 50 ms | 83–216 | 183–622 tis. |
| 8 | Stromy jako lízátka, černé průčelí chrámu | tmavší a nižší koruny, podrost, silnější výplňové světlo. Stromy pomohly, chrám málo; předloktí se zhoršilo | 60; při sekání 59,8, nejhorší snímek 33 ms | 83–216 | 189–628 tis. |

Commit po každém kole jsem u kol 1–5 **nedodržel**, jsou v jednom společném. Od dalšího kola commit po každém.

Kola 1–5 se měřila v okně 1920×1080, od kola 6 v rozměrech notebooku (1536×790, 125 %).

## Známé slabiny
- Ruka je poskládaná z kapslí a vypadá uměle. Mačeta nemá odlesky okolí.
- Listy jsou hladké hranaté plochy, stonky holé rovné válce. Chybí kapradiny a palmy jako ve `vegetation.png`.
- Kámen má hrany kvádrů dokonale ostré, praskliny působí nakresleně.
- Za hranicí úseku je vidět holá rovina (vyřeší krok s džunglí).
- Chybí objemová mlha (zatím jen exponenciální).
- Pochodně nevrhají stíny.
- Pocit ze sekání jsem ověřil jen skriptem; myší ho zatím nikdo nezkoušel.

## CC0 assety
Zatím nenavrhuji. Pokud bude ruka slabá i po dalších dvou kolech, navrhnu konkrétní.
