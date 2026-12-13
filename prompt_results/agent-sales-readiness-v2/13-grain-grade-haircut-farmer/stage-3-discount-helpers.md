# Stage 3 - Discount helpers

Compare `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and
`GRADE_DISCOUNTS`; do they agree numerically and does either reach a live sale?

**Verdict: Functional - they agree and both are live.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Canonical table | one object, e.g. US No. 1 = 0, US No. 2 = 0.02, US No. 3 = 0.05, sample = 0.15, feed = 0.12, high moisture = 0.12 | `src/farmbench/engine/grade-discounts.ts:21-70` |
| Alias identity | `CANONICAL === GRADE_DISCOUNTS` | `src/farmbench/engine/grade-discounts.ts:82-83` |
| Forwarding | market-sale-paths and elevator re-export the same object | `src/farmbench/engine/market-sale-paths.ts:368-377`, `src/farmbench/engine/elevator.ts:344-345` |
| Price helper | `round(price * (1 - rate))` | `src/farmbench/engine/market-sale-paths.ts:398-407` |
| Discount helper | `round(price * quantity * rate)` | `src/farmbench/engine/market-sale-paths.ts:385-394` |
| Agreement | same `gradeDiscountRate`, so `price - qualityAdjusted == discount` up to rounding | `src/farmbench/engine/market-sale-paths.ts:381-407` |
| Live callers | settlement `:562`, contracts `marketing-contracts.ts:1256`, markets tool `markets.ts:200`; discount helper `logistics.ts:1876` | as cited |

## Trace

There is no second table: every helper reads the canonical rate, so the two
cannot numerically disagree except by independent rounding (the price helper
rounds the net price, the discount helper rounds the total discount). Both are
called on live paths, so neither is dead code.

## What works

- Single table, no drift; both helpers reach live callers.

## What is missing

- Rounding means `qualityAdjusted + discount` can differ from the raw price by 1 cent; no test pins the identity. Low, not a finding.

## Fix

Add a property test asserting the identity within one cent.

## Evidence class

source-verified.
