Vytvoř v Three.js first-person scénu: mezoamerický chrám v džungli za
soumraku (vzhledem blízký Palenque a Tikalu). Priorita je vizuál a pocit
ze sekání mačetou.

PROSTŘEDÍ
- Můj počítač: GPU [DOPLŇ], rozlišení [DOPLŇ].
- Cíl: 60 FPS v Chrome.
- Spuštění jedním příkazem, postup napiš do README.md.
- Nevymýšlej si API. Ověř je proti nainstalované verzi Three.js.

VIZUÁL
- Stíny, objemová mlha, bloom.
- Pochodně s částicemi ohně a jisker, s mihotavým světlem.
- Procedurální textury kamene (zvětrání, mech, spáry).
- Pohupující se vegetace.

REFERENCE
- ./ref/main.png určuje styl, barvy, světlo a náladu.
- Ostatní obrázky v ./ref slouží jen pro detaily podle názvu souboru.
- Pokud ./ref chybí nebo je prázdná, zastav se a řekni mi to.

ASSETY
- Žádné nemám. Vše vytvoř procedurálně.
- Pokud bude některý prvek i po dvou kolech vypadat slabě, řekni to
  a navrhni konkrétní CC0 asset. Nestahuj ho bez mého souhlasu.

OVLÁDÁNÍ A SEKÁNÍ
- WASD + myš, hráč drží mačetu, levé tlačítko sekne.
- Husté listí blokuje cestu. Zasažené listy se oddělí, spadnou
  a rozletí se úlomky. Prosekaným místem se dá projít.
- Zásah musí odpovídat dráze čepele, ne jen středu obrazovky.
- Parametry sekání (rychlost, dosah, odpor, množství úlomků) dej na
  jedno místo, ať se dají snadno ladit.

POSTUP
1. Napiš stručný plán a hlavní technická rizika.
2. Udělej testovací úsek 10 × 10 m se sekáním a základním osvětlením.
3. ZASTAV SE a počkej, až sekání vyzkouším a dám zpětnou vazbu.
4. Po mém schválení rozšiř džungli a postav chrám.

KONTROLA KVALITY
- Po každé větší úpravě udělej Playwright screenshoty ze stejných
  4–5 míst, ulož je do ./shots/kolo-N.
- Kriticky je porovnej s referencí, pojmenuj největší nedostatek
  a oprav ho. Udělej aspoň 5 takových kol.
- Ke každému kolu zapiš do PROGRESS.md: nedostatek, opravu, FPS,
  draw calls a počet trojúhelníků.
- FPS měř v okně s GPU. Vypiš použitý WebGL renderer. Pokud běží
  softwarově, FPS neuváděj jako platné.
- Přidej do hry počítadlo FPS.
- Po každém kole udělej git commit. Složku ./ref dej do .gitignore.
- Nehodnoť se shovívavě. Co nevypadá dobře nebo nefunguje, napiš.