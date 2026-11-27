# Stage 3 — Grade multiplier

Check: Check `gradeMultiplier` on the sale path; is the shell grade actually consumed?

## What works

`gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:316-320`) derives 1-d discount from the canonical table; `GRADE_DISCOUNTS` includes `free-range A: 0` and `A: 0` (`grade-discounts.ts:34,37`). The livestock sale folds each lot's grade through `gradeMultiplier` into `lotQualityMultiplier` (`registry-livestock-sales.ts:514-529`), then into `productQualityMultiplier` (`:530-538`) and cash (`:975-982`).

## What is broken or missing for an AI agent

The egg grade label is not separately readable in `buildObservation`; only the multiplier is visible in the post-sale receipt. An agent cannot tell whether a low price came from shell quality or a lot grade haircut.

## How to fix

Report both `lotGradeMultiplier` and `eggShellQualityMultiplier` in the sale result with their product.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
