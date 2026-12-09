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
| 9 | Předloktí zakrývá obraz, chrám tmavý a zamechovaný | paže jako samostatný díl k pevnému lokti, vlastní světlejší textura chrámu | 60; při sekání 59,8, nejhorší snímek 33 ms | 83–216 | 189–628 tis. |
| 10 | Celý obraz tmavý | expozice 1,18, silnější rozptýlené světlo | 60; při sekání 59,9, nejhorší snímek 18 ms | 83–216 | 189–628 tis. |
| 11 | Ruka z kapslí („párky“) | souvislá síť z hladce spojeného pole (`src/hand.js`), klouby a rýhy ve vrcholových barvách | 60; při sekání 59,8, nejhorší snímek 33 ms | 65–198 | 213–652 tis. |
| 12 | Chrám z hladkých kvádrů | rozpadlé římsy z jednotlivých kamenů, reliéfní vlys (masky a meandry), šlahouny přes hrany; nové stanoviště `12-reliefy` | 60; při sekání 59,9, nejhorší snímek 17 ms | 68–201 | 279–718 tis. |
| 13 | Popředí jednolitě zelené, bez hloubky | porost u země tmavší, vršky světlejší, čtyři odstíny listů (`FOLIAGE` v configu); prosvítání v barvě listu | 60; při sekání 59,8, nejhorší snímek 33 ms | 68–201 | 279–718 tis. |
| 14 | Listy jako hladké hranaté plochy | oblý obrys se špičkou, zvlněný okraj, normálová mapa žilnatiny; první běh byl pruhovaný, žíly zeslabeny | 60; při sekání 59,9, nejhorší snímek 18 ms | 68–201 | 298–802 tis. |
| 15 | Pochodně přepalují kámen, držáky u svatyně visí ve vzduchu | světlo odsazené 0,45 m od stěny; pochodně mají směr od stěny (`out`) | 60; při sekání 59,9, nejhorší snímek 18 ms | 68–201 | 298–802 tis. |
| 16 | Ve svatyni plochá tmavá deska nad holou zdí | překlad nad vchody, ustupující klenba, stéla s maskou, boční desky, oltář s kolizí a dvě pochodně uvnitř | 60; při sekání 59,9, nejhorší snímek 18 ms | 72–205 | 299–803 tis. |
| 17 | Z vrcholu chrámu holé tyče s trsy nad hlínou, bez mlhy | koruny z kulatých trsů, spodní větve, střední patro lesa; pásy páry viditelné jen z výšky (`fog.js`) | 60; při sekání 59,8, nejhorší snímek 33 ms | 72–205 | 315–819 tis. |
| 18 | Úlomky při seku jako ploché trojúhelníky | zubaté prohnuté útržky listů různé velikosti, ze stonků třísky a cáry; první běh měl třísky jako bílé jehly, ztmaveny | 60; při sekání 59,9, nejhorší snímek 18 ms | 73–206 | 322–826 tis. |
| 19 | Pruhované listy („zebra“) v záběru seku | méně postranních žil, nepravidelné a k okraji slábnoucí, mělký reliéf; první běh měl místo pruhů „mramor“, ztlumen šum (`textures.js`) | 60; při sekání 59,9, nejhorší snímek 18 ms | 73–206 | 322–826 tis. |
| 20 | Stonky, větve a kmeny jako lešení | prohnuté stonky a liány s větším náklonem a odstíny do hněda, zkroucené větve proměnlivé tloušťky, křivé kmeny (`wood.js`); první běh měl výhled na 48 FPS, ubráno segmentů | 60; při sekání 59,6, nejhorší snímek 100 ms (v předchozím běhu 17 ms) | 77–206 | 342–856 tis. |
| 21 | Listy zblízka jako lomené plochy | 7–11 řezů místo 6–8, zhuštěné u řapíku a špičky, pomalejší zvlnění okraje (dřív cikcak), mírný oblouk střední žíly; první běh s 12 řezy měl 1155 tis. trojúhelníků, ubráno. Zlepšení je mírné | 60; při sekání 59,9, nejhorší snímek 17 ms | 77–206 | 379–991 tis. |

Commit po každém kole jsem u kol 1–5 **nedodržel**, jsou v jednom společném. Od dalšího kola commit po každém.

Kola 1–5 se měřila v okně 1920×1080, od kola 6 v rozměrech notebooku (1536×790, 125 %).

## Známé slabiny
Přednost podle zadání: vizuál a pocit ze sekání.
- Z vrcholu chrámu: les v dálce je souvislejší, ale kolem hratelné plochy jsou dál vidět rovné kmeny a holá hlína; koruny mají ploché spodky ve stejné výšce, pásy mlhy jsou slabší než v ref/temple.png.
- Listy zblízka mají po kole 21 méně zlomů, ale široké listy dál končí rovným klínem a působí ploše. Další řezy už stojí hodně trojúhelníků; zkusit jiný obrys (zaoblená ramena špičky) nebo příčné prohnutí.
- Úlomky při seku jsou drobné a na snímku málo čitelné; v pohybu neověřeno.
- Bariéry už nejsou lešení, ale liány jsou tenké nitě a velké kmeny po stranách mají jednotnou kůru bez kořenů a porostu. Pahýl po seku se prohne trochu jinak, než sedí jeho listy (pár cm).
- Ruka je souvislá, ale bez nehtů a vrásek; předloktí je hladký válec.
- Vnitřek svatyně je na interiér příliš světlý (rozptýlené světlo nezná stěny); reliéf stély je z hranatých kvádrů.
- Popředí má víc hloubky, ale odstíny jsou ve večerním světle jen mírně rozlišitelné.
- Test sekání v `tools/shots.mjs` má velký rozptyl dosažené vzdálenosti mezi běhy; občas běh spadne na 1 FPS a je nutné ho opakovat.
- Reliéfy chrámu jsou z hranatých kvádrů s roztaženou texturou; hrany schodiště a vnějšek svatyně zůstaly hladké.
- Třetí bariéra z dálky pořád působí jako řídká řada stonků.
- Listy zblízka mají pořád rovné úseky obrysu a skvrnitý povrch; stromy prozradí zkřížené karty.
- Mlha je analytická výšková se statickými chomáči, bez světelných paprsků.
- Pochodně nevrhají stíny.
- Nový švih jsem ověřil jen skriptem a snímkem; pocit v ruce automaticky ověřit nejde.

## CC0 assety
Zatím nic nestaženo. Ruka je procedurální.
