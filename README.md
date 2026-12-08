# CC-Mayan-Test

Three.js, first-person: mezoamerický chrám v džungli za soumraku.
**Stav: testovací úsek 10 × 10 m se sekáním.** Džungle a chrám přijdou po schválení sekání.

## Spuštění
Potřeba Node.js 20+ a Chrome.

```
npm start
```

Doinstaluje závislosti a otevře hru v prohlížeči. Klikni do okna.

## Ovládání
WASD pohyb · myš rozhled · levé tlačítko sek (držením opakovaně) · Shift běh ·
F celá obrazovka · R obnoví porost · F1 ladicí výpis · Esc uvolní myš

## Ladění
Vše v [`src/config.js`](src/config.js): `CHOP` (rychlost, dosah, odpor, úlomky), `PLAYER` (kolize), `GFX` (rozlišení, bloom, stíny).

## Kontrola kvality
```
npm run shots -- 6     # screenshoty a měření do shots/kolo-6
npm run stats          # přepočet STATS.md
```
Plán: [PLAN.md](PLAN.md) · kola: [PROGRESS.md](PROGRESS.md) · statistika: [STATS.md](STATS.md)
