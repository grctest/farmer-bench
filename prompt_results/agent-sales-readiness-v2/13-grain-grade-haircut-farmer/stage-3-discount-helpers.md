# Stage 3 — Discount helpers

Check: Compare `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and `GRADE_DISCOUNTS`; do they agree numerically and does either reach a live sale?

## What works
 `GRADE_DISCOUNTS` is one identity-checked object: defined at `src/farmbench/engine/grade-discounts.ts:21-65` (`US No. 1` 0, `US No. 2` 0.02, `US No. 3` 0.05, `high moisture` 0.12, `light test weight` 0.08, `sample` 0.15) with default 0.05 (`:73`) and `CANONICAL_GRADE_DISCOUNTS` the same binding (`:82-83`). `src/farmbench/engine/market-sale-paths.ts:128-129` forwards that object and `:140-141` reads the rate. `qualityAdjustedPriceCents` (`:158-166`) returns `round(price * (1 - rate))`; `settledLotPriceCents` calls it at `:215-218`, so the haircut is inside the authoritative price. `marketing-contracts.ts:1142` is a second live consumer. Numbers cannot disagree because both helpers read the same table.

## What is broken or missing for an AI agent
 `gradeDiscountFromPriceCents` (`market-sale-paths.ts:145-151`) and its alias `gradeDiscountCents` (`:154`) have **zero live call sites**; the only definitions are the two lines in that file. [[lat.md/catalog-domains#Operations catalogs]] nevertheless calls it "the live grade discount" and points agents at it. A distinct same-named `gradeDiscountCents` alias exists in `elevator.ts:306-316` but forwards `gradeDiscountTableCents`, which returns the **rate**, not cents (`:130-138`). These two exported names disagree in unit and semantics.

## How to fix
 Either delete `gradeDiscountFromPriceCents`/alias or wire it into a published quote receipt that needs a cents haircut; update `lat.md/catalog-domains.md` to cite `qualityAdjustedPriceCents`; rename `elevator.ts#gradeDiscountTableCents` to `gradeDiscountRate` (keeping a deprecated alias) so a rate is never read as cents.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
