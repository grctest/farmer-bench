# Stage 7 — Regrade opportunity

The agent should be able to improve a lot's grade before sale and see the realized price change. Drying and aeration are real state mutations that regrade and revalue lots; the link from the new grade to cash is the same `settledLotPriceCents` path as any other grade.

## What works

- `dryGrainLot` (`src/farmbench/engine/drying.ts:331-370`) calls `estimateDrying` (`:345`), recomputes quantity/moisture/value, sets `grade: grainGradeAfterDrying(lot.grade, targetMoisturePct)` (`:364`) and persists `dryingFeePaidCents` (`:353-365`) so a later elevator settlement does not double-charge. [[lat.md/crops#Yield and harvest]]
- `grainGradeAfterDrying` lives in `src/farmbench/engine/crop-quality.ts:834` and has live callers in `drying.ts:364,928` and `src/farmbench/tools/registry/storage.ts:448,597`; the `dry_batch` tool therefore mutates a sellable lot's grade.
- The aeration path (`drying.ts:928`) likewise regrades after moisture change, and `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:705-716`) downgrades lots with a wide bin moisture spread.
- Once regraded, `saleableLots` exposes the new grade and `gradeDiscountRate` (`src/farmbench/engine/observe-views.ts:325-375`) and `sell_spot` settles from `settledLotPriceCents` (`:398`), so a higher grade reaches cash.

## What is broken or missing for an AI agent

- `dry_batch` charges a drying fee but the grade improvement is only realized if the new grade crosses a band boundary; an agent cannot preview `gradeAfterDrying` before paying because no read tool returns the projected grade (the observation only shows current grade and `projectedMoisturePct` via `moistureSettlementPreview`).
- There is no per-lens counterfactual showing that regrading actually raised net cash after the drying fee; the committed `grade_moisture_settlement` scenario reports a net loss of 6,309 cents.

## How to fix

- Expose `grainGradeAfterDrying(lot.grade, target)` and the resulting `qualityAdjustedPriceCents` delta as a dry-run preview in `get_inventory` or `dry_batch dry_run: true`.
- Add a graded-vs-ungraded NAV counterfactual that nets the drying fee and asserts a positive grade premium on seed 1.

## Evidence

Source-verified: `drying.ts:331-370,928`; `crop-quality.ts:834`; `storage.ts:448,597`; `elevator.ts:705-716`; `observe-views.ts:325-375`; `markets-tool-sell-spot.ts:398`. Runtime probe unavailable (EIO), see folder README.
