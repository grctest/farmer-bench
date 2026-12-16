# Bloom-calendar farmer - environmental readiness audit

Lens: wildflower nectar windows and crop bloom state drive honey flow, and mowing
a bloom crop blackouts nectar. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-placement.md](02-placement.md) |
| 3 | [03-calendar-windows.md](03-calendar-windows.md) |
| 4 | [04-mowing-blackout.md](04-mowing-blackout.md) |
| 5 | [05-honey-flow.md](05-honey-flow.md) |
| 6 | [06-harvest-grade.md](06-harvest-grade.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The calibrated bloom calendar is loaded and used, bloom bonuses reach nectar
flow, and mowing a forage strip really triggers a 45-day dearth. But the
wildflower calendar is converted with flat 30-day months and no March-based
offset, so it is about 59 days out of phase with the real calendar, and mowing
a blooming cash crop cannot stamp the blackout. One High, two Medium, two Low.

## Key sources

`src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`;
`src/farmbench/engine/bees.ts#apiaryBloomActive`, `#updateColony` (lines 1258-1315);
`src/farmbench/engine/apiary-quality.ts#bloomBonusForField`, `#BLOOM_CROPS`,
`#FORAGE_CUT_NECTAR_WINDOW_DAYS`;
`src/farmbench/engine/observe-views.ts` (bloomCalendar projection line 4437);
`src/farmbench/engine/forage.ts` (`lastForageCutDay`);
`src/farmbench/catalog/data/apiary/apiary.json`;
`lat.md/livestock.md#Apiary`.
