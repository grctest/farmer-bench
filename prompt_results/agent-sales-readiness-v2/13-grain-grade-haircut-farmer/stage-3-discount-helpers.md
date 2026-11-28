# Stage 3 — Discount helpers

Design intent: the docs name `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and `GRADE_DISCOUNTS` as the grade-discount authorities.

Current source: the canonical table lives in `engine/grade-discounts.ts:21-65` (`sample: 0.15` at `:45`, `US No. 1: 0` at `:29`, `high moisture: 0.12` at `:38`, `feed: 0.12` at `:40`) and is re-exported as `GRADE_DISCOUNTS` at `market-sale-paths.ts:128-129`. `qualityAdjustedPriceCents` (`:158-166`) returns `price × (1 - rate)`. `gradeDiscountFromPriceCents` (`:145-151`) returns `price × qty × rate`; alias `gradeDiscountCents` at `:154`. Both read the same `gradeDiscountRate` (`:140-142`), so they agree numerically.

Runtime probe (Node native TS): `GRADE_DISCOUNTS['sample']=0.15`; `qualityAdjustedPriceCents(10000,'sample')=8500`; `qualityAdjustedPriceCents(10000,'US No. 1')=10000`; `gradeDiscountFromPriceCents('sample',10000,100)=150000`; `gradeMultiplier('sample')=0.85`. [runtime-probed]

Live callers: `qualityAdjustedPriceCents` ← `settledLotPriceCents` (`market-sale-paths.ts:215`) ← `spotQuoteForLot`/`sell_spot` (settlement path); `gradeDiscountFromPriceCents` ← `logistics.ts:1735` (ticket haircut line) — **no longer dead**. `GRADE_DISCOUNTS` is also published by `get_quality_schedule` (`quotes.ts:376-378`).

Verdict: **works**; residual unit-naming caveat is F13-04. [source-verified + runtime-probed]
