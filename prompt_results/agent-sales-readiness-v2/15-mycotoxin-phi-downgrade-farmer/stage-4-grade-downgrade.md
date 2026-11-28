# Stage 4 — Grade downgrade

Design intent: `GRADE_DISCOUNTS` must be applied to the settled price of a downgraded lot.

Current source: the canonical table is `engine/grade-discounts.ts:21-65` with `sample: 0.15` (`:45`); `market-sale-paths.ts:128-129` re-exports it. `qualityAdjustedPriceCents` (`:158-166`) computes `price × (1 - rate)` and is called by `settledLotPriceCents` at `:215-218`; the payable price is the graded quote (`:271-284`). The downgrade gate is `effectiveGradeForLot` (`drying.ts:803-831`), used by `spotQuoteForLot` (`markets.ts:742`) and `sell_spot` (`markets-tool-sell-spot.ts:513-553`).

Runtime probe: `GRADE_DISCOUNTS['sample']=0.15`, `qualityAdjustedPriceCents(10000,'sample')=8500`, `gradeMultiplier('sample')=0.85`. [runtime-probed]

Verdict: **works** — a downgraded lot pays less in real cash. [source-verified + runtime-probed]
