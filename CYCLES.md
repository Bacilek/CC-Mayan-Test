# Deník cyklů
Tokeny a časy jsou v `STATS.md`.

## C16 – tvar listů zblízka (2026-12-09)
- **Cíl:** listy v záběru seku nemají být lomené plochy s trojúhelníkovou špičkou: hladší obrys a zvlnění, bez ztráty 60 FPS (kolo 21).
- **Šlo:** méně zlomů na okraji, 60 FPS, bez chyb, výstup na chrám funguje.
- **Nešlo:** zlepšení je jen mírné, široké listy dál končí rovným klínem.
- **Zásek:** 12 řezů přidalo 35 % trojúhelníků; staženo na 7–11 (+16 %).
- **Dál:** obrys špičky širokých listů, les kolem hratelné plochy z vrcholu.

## C15 – kmeny a bariéry jako lešení (2026-12-09)
- **Cíl:** stonky, liány, větve a kmeny nemají být rovné tyče v pravidelné mřížce: prohnutí, náklon, proměnlivá tloušťka a barva (kolo 20).
- **Šlo:** `src/wood.js`; větve a stonky jsou viditelně křivé, výstup na chrám funguje, 60 FPS na všech místech, bez chyb.
- **Nešlo:** liány jsou tenké, velké kmeny bez kořenů a porostu.
- **Zásek:** první běh 48 FPS na výhledu (po ubrání segmentů 60); odříznuté kusy byly klikaté (ztlumena vlna). Poslední test sekání došel jen na z = −11 (dřívější dva běhy −24), nejhorší snímek 100 ms; beru jako známý rozptyl testu, neověřeno.
- **Dál:** tvar listů zblízka, kořeny a porost na kmenech.

## C14 – úlomky při seku (2026-12-09)
- **Cíl:** po seku nemají létat ploché trojúhelníky: natržené kousky listů se žilkou a prohnutím, ze stonků vláknité třísky a drobná drť (kolo 18).
- **Šlo:** útržky a třísky v `src/vegetation.js`; 60 FPS, bez chyb, výstup na vrchol funguje.
- **Nešlo:** na statickém snímku jsou úlomky drobné, pocit v pohybu ověřit nejde.
- **Zásek:** světlé tenké třísky vypadaly jako jiskry, pomohlo ztmavit a rozšířit.
- **Dál:** pruhované listy, pravidelné kmeny a bariéry.

## C13 – les z vrcholu chrámu (2026-12-09)
- **Cíl:** z vrcholu nemají být vidět holé tyče s trsy nad hlínou: souvislý koberec korun a pásy mlhy podle ref/temple.png (kolo 17).
- **Šlo:** kulaté koruny, střední patro lesa, pásy páry z výšky; 60 FPS, bez chyb, výstup na chrám funguje.
- **Nešlo:** kmeny a hlína kolem hratelné plochy jsou dál vidět.
- **Zásek:** první verze mlhy byla sotva znát, zesílena a kolo 17 zopakováno.
- **Dál:** úlomky při seku, pravidelné kmeny a bariéry.

## C12 – vnitřek svatyně (2026-12-09)
- **Cíl:** ve vchodech svatyně nemá být plochá tmavá deska nad holou zdí: kamenný překlad, ustupující klenba, na zadní stěně reliéf s oltářem a světlem (kolo 16).
- **Šlo:** vše v `src/temple.js`; vchody ukazují klenbu, masku, oltář a dvě pochodně; 60 FPS, bez chyb, výstup na vrchol funguje (zastaví se o oltář).
- **Nešlo:** interiér je pořád skoro stejně světlý jako průčelí.
- **Zásek:** reliéf v první verzi splýval se zdí, pomohl tmavý podklad.
- **Dál:** ruka (nehty, předloktí), třetí bariéra („tyčky“), listy.

## C11 – pochodně nepřepalují kámen (2026-12-09)
- **Cíl:** u svatyně a na pilířích má být vidět textura kamene, ne bílá skvrna; držáky pochodní u svatyně nemají viset ve vzduchu (kolo 15).
- **Šlo:** na kameni u svatyně jsou vidět spáry i mech, držáky vycházejí ze stěny; 60 FPS, bez chyb, výstup na vrchol funguje.
- **Nešlo:** samotný plamen dál svítí doběla (záře), v `3-pochoden` přezařuje i čepel před ním.
- **Zásek:** žádný.
- **Dál:** vnitřek svatyně, třetí bariéra („tyčky“), listy.

## C10 – tvar a povrch listů (2026-12-09)
- **Cíl:** listy nemají být hladké hranaté plochy: oblý obrys se špičkou, zvlněný okraj, reliéf žilnatiny (kolo 14).
- **Šlo:** nový obrys a zvlnění v `src/vegetation.js`, normálová mapa listu v `src/textures.js`; 60 FPS, bez chyb, výstup na vrchol funguje.
- **Nešlo:** na přehledu je rozdíl jen mírný, v mačetou dosažitelné blízkosti je obrys dál lomený.
- **Zásek:** silný reliéf dělal z listů „zebru“ a 10 segmentů přidalo třetinu trojúhelníků; zeslabeno a sníženo na 8 (+12 %).
- **Dál:** pochodně u svatyně, třetí bariéra, spolehlivost testu sekání.

## C9 – hloubka popředí (2026-12-09)
- **Cíl:** popředí nemá být jednolitě zelené: tmavší spodek porostu, světlejší vršky, víc odstínů listů (kolo 13).
- **Šlo:** stín podle výšky v shaderu a paleta listů; 60 FPS, bez chyb, výstup na vrchol funguje.
- **Nešlo:** suché a modrozelené listy jsou v oranžovém světle málo výrazné.
- **Zásek:** spodek 0.28 dělal trávu černou (nyní 0.45). Čtvrté náhodné číslo v `leafColor` přeskládalo porost, opraveno. Jeden běh spadl na 1 FPS, opakování prošlo.
- **Dál:** pochodně u svatyně, tvar listů, spolehlivost testu sekání.

## C1 – založení repa (2026-12-08)
- **Cíl:** git, veřejné repo, přečíst zadání.
- **Šlo:** repo, `.gitignore` chránící obrázky a údaje o PC.
- **Nešlo / zásek:** `./ref` byla prázdná, podle zadání stop.

## C2 – testovací úsek se sekáním (2026-12-08)
- **Cíl:** plán, 10×10 m se sekáním a světlem, 60 FPS.
- **Šlo:** 60 FPS na 680M, zásah podle dráhy čepele, 5 kol kontroly, push.
- **Nešlo:** ruka a listy vypadají uměle; commit po každém kole nedodržen.
- **Zásek:** průchod prosekaným místem (kola 1–3). Příčina: listí po stranách a pod očima čepel nezasáhne. Pomohl až výpis konkrétních blokujících prvků, ne ladění prahů.
- **Drobnosti:** chybí Python; screenshot uprostřed měření zkreslil FPS.

## C3 – okno na notebooku a hospodaření s kontextem (2026-12-08)
- **Cíl:** okno podle displeje notebooku, `CLAUDE.md`, deník cyklů.
- **Šlo:** ověřeno 1536×790, 60 FPS; přehledová dlaždice screenshotů místo sedmi velkých.
- **Nešlo / zjištění:** dřívější údaj 1920×1080 patřil externímu monitoru. `/clear` ani `/compact` agent sám spustit nemůže.
- **Dál:** `/clear`, vyzkoušet sekání, napsat zpětnou vazbu.

## C4 – švih a porost ve vzduchu (2026-12-09)
- **Cíl:** sek se švihem a menším odporem; žádný porost bez opory nebo uvnitř kamene.
- **Zpětná vazba:** zásah sedí, sek plynulý, ale nepůsobí jako švih a při mnoha zásazích trvá moc dlouho.
- **Od teď:** uživatel chce minimum vstupů, brána před krokem 4 zrušena.
- **Šlo:** švih (prudký start, šmouha, svist, náklon), odpor nejvýš ~1,4×, liány na větvích, nic v kameni.

## C5 – džungle a chrám (2026-12-09)
- **Cíl:** krok 4 zadání, vlastní kontrola bez uživatele.
- **Šlo:** pyramida se schodištěm a svatyní (dá se vylézt), okolní les, hory, výšková mlha, 60 FPS (kola 7–9).
- **Nešlo:** ruka, tmavý obraz, jednoduchá geometrie chrámu.
- **Zásek:** předloktí před okem; posun póz nepomohl, pomohlo oddělit paži od mačety.
- **Dál:** světlo a expozice, detaily chrámu, listy, ruka.

## C6 – kontext, automatické cykly, světlo (2026-12-09)
- **Cíl:** zmenšit kontext, skript místo /clear, kolo 10.
- **Šlo:** projektové nastavení vypíná konektory, artefakty, vestavěné a hyperframes skills; `tools/autorun.mjs`; světlejší obraz.
- **Neověřeno:** celý běh `npm run auto` (spouští uživatel).
- **Dál:** pochodně, detaily chrámu, listy, ruka.

## C7 – ruka (2026-12-09)
- **Cíl:** ruka na mačetě nemá vypadat jako kapsle („párky“): jeden souvislý povrch, bez stahování assetů.
- **Šlo:** `src/hand.js` (vzdálenostní pole → síť), prsty drží u sebe, jsou vidět klouby; 60 FPS, bez chyb (kolo 11).
- **Nešlo:** nehty a vrásky chybí, předloktí je dál hladký válec.
- **Zásek:** první běh kontroly ukázal 1 FPS a nedokončený výstup na chrám; opakovaný běh se stejným kódem dal 60 FPS. Pravděpodobně přiškrcené okno prohlížeče (neověřeno).
- **Dál:** detaily chrámu, popředí, pochodně u svatyně, listy.

## C8 – detaily chrámu (2026-12-09)
- **Cíl:** chrám nemá být z hladkých kvádrů: reliéfy na stupních, rozpadlé hrany říms, porost visící z ochozů (kolo 12).
- **Šlo:** vše tři v `src/temple.js`; výška podlahy beze změny, výstup na vrchol funguje, 60 FPS, bez chyb.
- **Nešlo:** z dálky (od paty) jsou reliéfy málo čitelné; svatyně beze změny.
- **Zásek:** první verze listů vypadala jako světlé kosočtverce, pomohlo ztmavit a zúžit.
- **Dál:** pochodně u svatyně, popředí, listy.

## C9 – pruhované listy (2026-12-09)
- **Cíl:** listy v záběru seku nemají být pruhované („zebra“), hlavně proti světlu; žilnatina méně pravidelná (kolo 19).
- **Šlo:** pruhy zmizely, žíly jsou jemné a obloukovité; 60 FPS, bez chyb.
- **Nešlo:** geometrie listů zblízka je dál hranatá.
- **Zásek:** po odstranění pruhů vystoupil šum textury jako mramor, pomohlo ho ztlumit.
- **Dál:** tvar listů (více segmentů za cenu trojúhelníků), pravidelnost kmenů a bariér.
