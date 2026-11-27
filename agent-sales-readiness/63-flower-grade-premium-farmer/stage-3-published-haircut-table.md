# Stage 3 — Published haircut table

`GRADE_DISCOUNTS` and `CANONICAL_GRADE_DISCOUNTS` must contain real florist haircuts; today all four grades silently fall to `DEFAULT_GRADE_DISCOUNT`.

## What works

- `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) is the single table; `CANONICAL_GRADE_DISCOUNTS` is the identical object (`:73-74`) and `market-sale-paths.ts:46-47` re-exports that exact binding, so there is no forked discount table.
- `gradeDiscountRate` (`market-sale-paths.ts:58-60`) reads only that table; `gradeDiscountFromPriceCents` (`:63-69`) and `qualityAdjustedPriceCents` (`:76-84`) are its only consumers.
- `GRADE_MULTIPLIERS` (`market-sale-paths.ts:223-231`) derives every multiplier from `GRADE_DISCOUNTS` via `1 - discount`, so adding a grade automatically updates the product-style multiplier.
- The honey A/B/C/processing ladder demonstrates correct table use: A=0, B=0.1, C=0.28, processing=0.6 (`grade-discounts.ts:32,39-42`) with `HoneyGrade` at `apiary-quality.ts:108`.

## What is broken or missing for an AI agent

- **All four florist keys are absent.** `florist_a`, `florist_b`, `florist_c`, `florist_cull` do not appear in `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`). `gradeDiscountRate` returns 0.05 for each (`:64`), so `qualityAdjustedPriceCents` pays 95% of base regardless of grade — the ladder is cosmetic (F-01).
- `gradeMultiplier` (`market-sale-paths.ts:234-238`) clamps the derived 0.95 into 0.25–1.5 and returns it for an unknown florist grade, so a cull lot is not protected on product-style outlets (F-02).
- The table has no provisional/source-register entries for flower grades; the file header (`grade-discounts.ts:11-18`) claims coverage of grain/carcass/forage/malting/apiary/grain-handling, not florist.
- No invariant asserts that every grade emitted by a harvest path exists in `GRADE_DISCOUNTS`, so a future flower grade would silently default again.

## How to fix

1. Add `florist_a`, `florist_b`, `florist_c`, `florist_cull` to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) with sourced haircuts (e.g. 0 / 0.08 / 0.18 / 1.0) and register them in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`.
2. Make `gradeMultiplier` return 0 for grades in `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) rather than the neutral default (`market-sale-paths.ts:234-238`).
3. Add a validation that every grade stamped by `applyCropWorkOrderCompletion` (`crop-completion.ts:1991-2005`) has a `GRADE_DISCOUNTS` key.

## Evidence

- `src/farmbench/engine/grade-discounts.ts:11-74`; `engine/market-sale-paths.ts:46-84,223-238`; `engine/apiary-quality.ts:108`; `engine/food-safety.ts:408-416`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then inspect `GRADE_DISCOUNTS` keys and `canonicalGradeDiscountRate('florist_c')`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-verified: key absent, rate = 0.05. [[lat.md/enterprise-economics#Chains and sale paths]]
