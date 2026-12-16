# Winter-colony-survival farmer - environmental readiness audit

Lens: winter loss, feed shortfalls and queen failure decide spring colony
strength. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-winter-survival-curve.md](02-winter-survival-curve.md) |
| 3 | [03-feed-shortfall.md](03-feed-shortfall.md) |
| 4 | [04-queen-failure.md](04-queen-failure.md) |
| 5 | [05-varroa-carryover.md](05-varroa-carryover.md) |
| 6 | [06-spring-build.md](06-spring-build.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Winter loss is settled per colony from a calibrated band plus feed/mite/queen
terms, starvation and the queen-failure clocks are live, and surviving colonies
drive spring flow and contracts. The calibrated *survivor curve* is advisory, the
live feed target is the catalog 15 kg rather than the calibrated 60 lb, and the
next queen checkpoint is not shown. One High, two Medium, two Low.

## Key sources

`src/farmbench/engine/calibrated-livestock.ts#apiaryWinterSurvivors`,
`#CALIBRATED_APIARY`, `#winterLossFraction`, `#calibratedWinterRationKg`;
`src/farmbench/engine/bees.ts#createApiarySystem` (winter loss at lines
1570-1640), `#winterFeedRationKg`;
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining`;
`src/farmbench/catalog/data/apiary/apiary.json`;
`lat.md/livestock.md#Apiary`.
