# Statistika

## Tokeny, čas, kola agenta
Generuje `npm run stats` z logu session. Běžící poslední odpověď v součtu ještě chybí.
Čas práce = od zadání po poslední akci, včetně čekání na nástroje a případná potvrzení.
Subagenti nebyli použiti.

<!-- auto:start -->
| Zadání | Čas práce (min) | Kola agenta (volání modelu) | Volání nástrojů | Vstup | Zápis do cache | Čtení z cache | Výstup |
|---|---|---|---|---|---|---|---|
| 1 | 0.5 | 5 | 7 | 10 | 26 352 | 213 001 | 2 010 |
| 2 | 10.7 | 15 | 45 | 32 | 89 037 | 1 444 535 | 53 532 |
| **celkem** | 11.2 | 20 | 52 | 42 | 115 389 | 1 657 536 | 55 542 |

Aktualizováno 2026-12-08T22:53 UTC.
<!-- auto:end -->

## Doby buildu
| Co | Čas |
|---|---|
| `vite build` (produkční build) | ~0,4 s |
| `npm install` (první instalace) | ~40 s |
| `node tools/shots.mjs` (jedno kolo kontroly) | ~1 min |

## Průběh
1. Založení repa; zastavení, protože `./ref` byla prázdná.
2. Přesun referencí, plán, ověření API proti Three.js r187 (`Clock` zastaralý, `PCFSoftShadowMap` odstraněný).
3. Testovací úsek 10 × 10 m, potom 5 kol screenshot → kritika → oprava (viz `PROGRESS.md`).
4. Zastavení před krokem 4 a čekání na zpětnou vazbu k sekání.
