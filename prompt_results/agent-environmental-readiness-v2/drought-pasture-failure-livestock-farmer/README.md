# Drought-pasture-failure livestock farmer - environmental readiness audit

Lens: declared drought raises per-head water demand while withering pasture, and
grazing growth, feed reserves and forage disaster aid decide survival. Fixed
seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-drought-declaration.md](02-drought-declaration.md) |
| 3 | [03-water-demand.md](03-water-demand.md) |
| 4 | [04-pasture-failure.md](04-pasture-failure.md) |
| 5 | [05-feed-reserves.md](05-feed-reserves.md) |
| 6 | [06-forage-disaster-aid.md](06-forage-disaster-aid.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Drought declaration, 1.5x water demand, pasture withering, reserve mortality and
forage disaster aid are all wired. The read side disagrees with settlement about
what "drought" means, and the shortfall notice omits the multiplier. One High,
two Medium, two Low.

## Key sources

`src/farmbench/engine/events.ts#droughtActiveForState`;
`src/farmbench/engine/livestock.ts#createLivestockSystem` (line 377);
`src/farmbench/engine/livestock-tick-helpers.ts` (line 335);
`src/farmbench/engine/livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`;
`src/farmbench/engine/grazing.ts#isPastureGrowingSeason`, `#DROUGHT_FORAGE_FACTOR`,
`#droughtForageFactor`; `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa`;
`src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`,
`#evaluateDisasterAid`; `src/farmbench/engine/care.ts` (line 642);
`lat.md/events-markets.md#Events`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`.
