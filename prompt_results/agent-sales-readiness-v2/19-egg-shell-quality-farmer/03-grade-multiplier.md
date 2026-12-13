# Stage 3 - Grade multiplier: is the egg grade consumed once?

## What the loop needs

The egg grade should map to exactly one price haircut. Two tables for the same grade is a defect.

## Source trace

- Egg lots are graded at collection: `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade` (1157-1178) returns `B` below 80% shell, else `free-range A` or `A`.
- The sale aggregates `settledLotGrade = worstGrade(lots...)` and, for eggs, `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])` (`registry-livestock-sales.ts:663-686`), then prices it with the canonical table via `settledLotPriceCents` -> `qualityAdjustedPriceCents` -> `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts`). `B` = 0.10 haircut, `C` = 0.28.
- Separately, `settlementStageMultiplier` multiplies by `eggShellQualityMultiplier`, which applies `eggLotShellMultiplier`: `B` = 0.6, `C` = 0.5 (`registry-livestock-sales.ts:245-250`, `1242`).
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (740-744) is the canonical grade-to-multiplier helper, but it has no egg caller.

## What works

The egg grade is definitely consumed - it is not dead.

## What is broken or missing

**Two disagreeing authorities discount the same grade, and both apply (F-19-01).** A B-grade egg lot is multiplied by 0.9 (canonical) and then 0.6 (shell stage) = 0.54, versus a single intended 0.9 or 0.6. `C` is 0.72 x 0.5 = 0.36 versus 0.72 or 0.5. The canonical `gradeMultiplier` is bypassed by a private table, so the "one table every grade reads" invariant in `grade-discounts.ts` does not hold for eggs.

## Fix

Decide the egg grade's single haircut. Either remove the `B`/`C` rows from `eggLotShellMultiplier` (leave shell quality to the flock stage) or exclude egg grade from the canonical `productGrade` read, and route the surviving table through `gradeMultiplier`.
