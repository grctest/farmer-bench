# Mite-seasonality farmer - environmental readiness audit

Lens: Varroa pressure should track warm brood-rearing months, and the audit asks
whether mite growth is seasonal or flat. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-mite-growth.md](02-mite-growth.md) |
| 3 | [03-treatment.md](03-treatment.md) |
| 4 | [04-forced-treatment.md](04-forced-treatment.md) |
| 5 | [05-colony-impact.md](05-colony-impact.md) |
| 6 | [06-sale.md](06-sale.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Mite growth is genuinely seasonal (`varroaSeasonFactor` Gaussian brood peak x
thermal factor), treatment knocks mites down with withdrawal windows, forced
treatment condemns supers and docks standing, and mite load feeds health and
winter loss. Growth is added after the knockdown in the same tick, the
threshold-day projection is null, and the alert threshold ignores season. One
High, two Medium, two Low.

## Key sources

`src/farmbench/engine/bees.ts#updateColony` (mite growth line 1306-1318),
`#createApiarySystem`; `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`;
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`;
`src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentCondemnsLot`,
`#forcedTreatmentStandingHit`; `src/farmbench/catalog/data/apiary/apiary.json`;
`src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`;
`lat.md/livestock.md#Apiary`.
