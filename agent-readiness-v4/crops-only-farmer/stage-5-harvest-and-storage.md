# Stage 5 — Harvest and storage (v4)

## Intended behavior

`lat.md/crop-operations.md` and `prompts/03-crops-only-farmer.md` §3.5 require harvest → grade/moisture/dockage → storage/drying with regrading, bin prep/spoilage and settlement into cash.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` and `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` settle plant/harvest into `cropStand` and graded lots. `src/farmbench/engine/drying.ts#dryGrainLot` recomputes `grade` via `grainGradeAfterDrying` (N-02 fixed). The grade table `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` covers emitted grades with a safe default discount (F-09). `settledLotPriceCents` (`market-sale-paths.ts`) carries lot value/grade into `sell_spot` cash (F-08). The v3 `ELEVATOR_REJECTED` recovery hint naming `manage_storage`/`dry_batch` is present (`src/farmbench/tools/registry/markets.ts`; F-10 core fixed). Integer-quantized stored forage/lots keep the safe-integer invariant intact.

**Broken/missing.** F-18/N-05 hygiene only: duplicate `gradeDiscountCents` alias and stale `dryGrainBatch`/`dryBatch` aliases in `src/farmbench/engine/drying.ts`, `src/farmbench/engine/elevator.ts`. Note that the `elevator.ts` table is a legacy lookup, not the live settlement path (`lat.md/marketing-channels#Elevator and freight`, F-16 fixed).

## Fix

Remove duplicate aliases after confirming no external consumers in `api-manifest.json`/public barrels.

## Verdict

Harvest/storage settle correctly with regrading; only dead-code hygiene remains.
