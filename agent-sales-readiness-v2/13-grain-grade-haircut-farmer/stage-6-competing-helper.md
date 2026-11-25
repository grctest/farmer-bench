# Stage 6 — Competing helper

The prompt asks whether `gradeDiscountFromPriceCents` is dead code or duplicates/disagrees with `qualityAdjustedPriceCents`. Current source: it is **live but diagnostic**. Its numeric result agrees with the canonical table, yet it does not drive the ticket line or cash; meanwhile two other published helpers have no production caller.

## What works

- `gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:48-54`) is called at `src/farmbench/tools/registry/logistics.ts:1144` with the effective grade, raw market price and paid bushels; its result is surfaced as `canonicalGradeHaircutCents` at `:1319`. [[lat.md/enterprise-economics#Chains and sale paths]]
- It agrees numerically with `qualityAdjustedPriceCents` because both use `gradeDiscountRate` over `GRADE_DISCOUNTS` (`market-sale-paths.ts:43-69`); `GRADE_MULTIPLIERS` is likewise derived from the same table (`:209-217`).
- `gradeDiscountCents` aliases both a price helper (`market-sale-paths.ts:57`) and a table helper (`elevator.ts:295`), and the table alias resolves to the canonical table, so no numeric contradiction exists.

## What is broken or missing for an AI agent

- **F-04:** the competing helper's live caller only echoes a number; the ticket line uses a separate derived `gradeHaircutCents` (`logistics.ts:1153`). An agent comparing `canonicalGradeHaircutCents` with the printed `grade_discount` can see different figures when premiums apply.
- **F-05:** `selectElevatorBuyer` (re-exported only at `src/farmbench/public/engine-markets.ts:40`) and `gradeDiscountTableCents` (`src/farmbench/engine/elevator.ts:287-293`) have no production caller. They are published helpers with no live caller — a finding under the brief's quality bar.
- `gradeDiscountTableCents` returns the table rate as a flat cents value (`?? 0`) rather than using the safe default, so a caller using it directly would price unknown grades as zero discount.

## How to fix

- Make the `grade_discount` ticket line come from `gradeDiscountFromPriceCents`, or delete the diagnostic echo so only one number is published.
- Wire `selectElevatorBuyer` into the buyer-ranking tool or remove it from the public barrel; route `gradeDiscountTableCents` through `gradeDiscountRate` so unknown grades default safely.

## Evidence

Source-verified: `market-sale-paths.ts:43-69,209-217`; `logistics.ts:1144,1153,1319`; `elevator.ts:282-295`; `public/engine-markets.ts:40`. Runtime probe unavailable (EIO), see folder README.
