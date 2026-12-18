# Winter-colony-survival farmer - environmental readiness audit (re-audit)

Lens: winter loss, feed shortfalls and queen failure decide spring colony
strength. Fixed seed, 365 days, public tools. Re-run after remediation against
the current `src/`.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This audit is **static**: no test, check
chain or full-season simulation was run, so nothing here is runtime-probed.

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

The winter mechanics are live. The calibrated 60 lb (27.17 kg) reserve is now
the single ration authority in the tick and the feed tool (prior H1 resolved),
winter loss is a real per-colony seeded draw from the calibrated band plus
feed/mite/queen terms with a ledger write-off and contract reconciliation,
day-60 and day-365 shortfall assessments bite, starvation has a grace window,
queen failure runs at three checkpoints and requeening recovers a queenless
colony, and Varroa is season-shaped, treatment-suppressed and an explicit
winter-loss input.

The serious gaps are observational and evidential. **No scenario or committed
baseline ever runs a populated apiary through a winter** - `apiary-fortnight`
starts with an empty apiary and only inspects it - and the published
`winter-colony-survival-farmer` lens is a synthetic honey-lot proxy that is not
marked `proxy`. On top of that, the feed ETA is in days but named and
thresholded as phase ticks, `winterRisk` never compares stores to the 27.17 kg
target, any live colony counts as a full pollination hive, requeening silently
suppresses nectar for 25 days, and the winter-loss roll ignores colony health
and population.

Of **15 open findings**, **1 is High, 6 Medium and 8 Low**. Prior H1 and L1 are
resolved, prior L2 is partially resolved, and prior M1/M2 remain (both
downgraded to Low). No Critical.

## Key sources

`src/farmbench/engine/bees.ts#createApiarySystem`, `#winterFeedRationKg`,
`#deriveWinterRisk`, `#effectiveHives`; the day-365 loss block
(bees.ts:1584-1654) and ration/starvation block (bees.ts:1452-1514);
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY`,
`#apiaryWinterSurvivors`, `#calibratedWinterRationKg`, `#winterLossFraction`;
`src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining`;
`src/farmbench/engine/apiary-gates.ts#splitGate`;
`src/farmbench/catalog/data/apiary/apiary.json`;
`lat.md/livestock.md#Apiary`, `lat.md/environmental-systems.md`.
