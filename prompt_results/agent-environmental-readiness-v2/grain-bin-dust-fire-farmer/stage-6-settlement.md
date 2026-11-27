# Stage 6 — Settlement

**Question:** are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?

## What works

- Both sale routes derive a graded price through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:71-194`), which applies `GRADE_DISCOUNTS` and honours the lot's settled value without letting caller marks mint money (`:154-186`). `sell_spot` settles the explicitly graded lot by id (`lat.md/events-markets.md#Markets and prices`).
- Night shrink changes lot quantity/value before sale (`market-system.ts:290-339`), so spoilage reaches delivered bushels.
- `GRADE_MULTIPLIERS` now includes `smoke_damaged` via derivation from `GRADE_DISCOUNTS` (`market-sale-paths.ts:209-217`), fixing the prior audit's missing-key finding.

## What is broken / missing for an agent

- **The sale regrade overwrites a more severe grade.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:391-394` sets `effectiveGrade = mycotoxinSuspect ? 'sample' : lot?.grade`, and `src/farmbench/tools/registry/logistics.ts:1046-1049` does the same. A lot that is both `smoke_damaged` (0.35 discount) and mycotoxin-suspect is sold as `sample` (0.15 discount), *reducing* the dock on the worst lots and understating dust-fire damage in realised cash (F-51-01).
- `BIN_DUST_FIRE_LOSS` has no enabling-tool mapping and no proactive grain-safety alert (stage 1/4), so the agent cannot trace a revenue drop back to the bin decision.
- No settlement reconciliation object combines quantity shrink, value cut and grade dock, so the double-counting is not auditable.

## How to fix

Compute the most severe applicable grade from `GRADE_DISCOUNTS` in both sale paths (e.g. `worstGrade(['smoke_damaged', 'sample'])` → smoke_damaged), pass that to `settledLotPriceCents`, and add a seed-1 test of a lot satisfying both predicates asserting the 35% dock and reconciled cash. Add a `grainSafetyAlerts()` source and the `BIN_DUST_FIRE_LOSS` notice tool mapping.

**Docs:** `lat.md/compliance-trade.md#Chain audit and verification`, `lat.md/events-markets.md#Markets and prices`.
