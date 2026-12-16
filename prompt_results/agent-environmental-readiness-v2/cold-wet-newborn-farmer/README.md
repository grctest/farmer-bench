# Cold-wet-newborn farmer - environmental readiness audit

Lens: rain, cold and dry bedding decide newborn survival, and brooders and creep
zones protect young stock. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-cold-wet-assessment.md](02-cold-wet-assessment.md) |
| 3 | [03-bedding-dry-zones.md](03-bedding-dry-zones.md) |
| 4 | [04-brooders.md](04-brooders.md) |
| 5 | [05-creep-zones.md](05-creep-zones.md) |
| 6 | [06-mortality-settlement.md](06-mortality-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The assessment chain is live: cold-wet exposure from shelter/bedding/temperature/
rain reduces newborn head in the Night tick, brooder temperature drives poultry
losses, creep warmth drives piglet losses, and condition diverges. The
bedding-dry window is contradictory (7 days in settlement vs 2 days in the alert,
with a year-boundary bug in the alert). One High, three Medium, two Low.

## Key sources

`src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`, `#assessBrooder`,
`#assessCreepZone`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`,
`#beddingDryFor`, `#beddingAgeDays`, `#BEDDING_DRY_DAYS`;
`src/farmbench/engine/livestock-tick.ts`; `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`;
`src/farmbench/engine/observe-alerts.ts` (line ~1780);
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (line 1190);
`lat.md/livestock.md#Herds`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`.
