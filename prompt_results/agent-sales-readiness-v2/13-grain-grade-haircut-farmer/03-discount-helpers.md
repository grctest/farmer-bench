# Stage 3 — Discount helpers

**Question:** do `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and
`GRADE_DISCOUNTS` agree numerically, and does either reach a live sale?

## What the source shows

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` is the single table
  (`US No. 1` 0, `US No. 2` 0.02, `high moisture` 0.12, `sample` 0.15, `feed`
  0.12, …), forwarded as `CANONICAL_GRADE_DISCOUNTS` and re-exported by
  `market-sale-paths.ts#GRADE_DISCOUNTS` and `elevator.ts`.
- `market-sale-paths.ts#gradeDiscountFromPriceCents(grade, price, qty)` =
  `round(price * qty * rate)`.
- `market-sale-paths.ts#qualityAdjustedPriceCents(price, grade)` =
  `max(0, round(price * (1 - rate)))`.
- Same rate, different rounding order. Example: price 333, rate 0.02, qty 7 →
  discount helper 47 cents; adjusted-price path 326 × 7 = 2,282 vs
  2,331 − 47 = 2,284 cents, a 2-cent divergence.
- Both are live: `qualityAdjustedPriceCents` inside
  `settledLotPriceCents` (`spotQuoteForLot`, marketing contracts);
  `gradeDiscountFromPriceCents` in `tools/registry/logistics.ts` ticket input
  (around line 1879) and the sale preview.

## Verdict

**Works with a rounding divergence (F1, Low).** The rates agree exactly; the
cent results can differ by a few cents between the elevator ticket and the spot
path for identical lots.

## Evidence

Source-verified: `engine/grade-discounts.ts#GRADE_DISCOUNTS`,
`engine/market-sale-paths.ts#gradeDiscountFromPriceCents`,
`#qualityAdjustedPriceCents`, `tools/registry/logistics.ts`.
