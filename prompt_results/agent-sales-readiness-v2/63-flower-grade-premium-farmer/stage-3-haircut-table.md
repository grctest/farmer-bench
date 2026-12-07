# Stage 3 - Published haircut table

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Canonical table | `GRADE_DISCOUNTS` | `src/farmbench/engine/grade-discounts.ts:21` | source-verified |
| Florist keys | `florist_a:0`, `florist_b:0.08`, `florist_c:0.22`, `cull:0.65` | `src/farmbench/engine/grade-discounts.ts:61` | source-verified |
| Alias is the same object | `CANONICAL_GRADE_DISCOUNTS = GRADE_DISCOUNTS` | `src/farmbench/engine/grade-discounts.ts:82` | source-verified |
| Sale path forwards, not forks | `GRADE_DISCOUNTS = NEUTRAL_GRADE_DISCOUNTS` | `src/farmbench/engine/market-sale-paths.ts:368` | source-verified |
| Haircut applied | `qualityAdjustedPriceCents` uses the rate | `src/farmbench/engine/market-sale-paths.ts:398` | source-verified |
| Unknown grade floor | `DEFAULT_GRADE_DISCOUNT = 0.05` | `src/farmbench/engine/grade-discounts.ts:73` | source-verified |

## Trace

`qualityAdjustedPriceCents(price, grade)` reads `GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT`. The florist ladder is present, monotonic (0, 0.08, 0.22, 0.65), and the identity alias means the elevator and sale paths share one object.

## What works

Every florist grade prices differently; none falls to the default.

## What is broken

Nothing functional. The prompt's premise that the four grades are absent is stale (F63-2), and the prompt's `florist_cull` key does not exist - the cull key is `cull` (F63-3).

## Fix

None in code.
