# Stage 3 — Grade preservation

The finished bouquet must inherit the source flower grade, and `qualityAdjustedPriceCents`/`gradeMultiplier` must keep a cull-input bouquet below a sound-input bouquet. The engine overwrites the grade instead.

## What works

- `processValueAddedBatch` carries provenance: `sourceLotId` is persisted in the batch (`:628`) and `processedFromLotId` on the output lot (`:679`), and `outputValueCents = consumedValueCents + totalCostCents` (`:612-616`). A cull source with a low booked value produces a lower-value finished lot.
- `finishedGoodSaleGate` (`value-added-processing.ts:342-376`) verifies `batch.sourceLotId` exists and `traceabilityComplete(lot)` (`:351`), so lineage is enforced at sale.
- `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) and `GRADE_MULTIPLIERS` (`market-sale-paths.ts:223-238`) provide a single haircut authority; a sound vs cull source would price differently **if** the grades were both in the table and the finished lot carried them.
- `sellFinishedGoodLot` rejects a lot with no origin batch (`markets.ts:147-167`), so an untraceable finished lot cannot be sold.

## What is broken or missing for an AI agent

- **Grade is overwritten, not preserved.** `processValueAddedBatch` stamps `grade: profile.grade` (`value-added-processing.ts:678`), e.g. `'preserved'` for canning or `'artisan'` for cheese. A bouquet made from a cull stem would carry the same line grade as one made from a sound stem, so `gradeAdjustedPriceCents` cannot differentiate them.
- No `florist_a/b/c/cull` key exists in `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`); unknown grades take the 5% default (`:64`), so even a preserved source grade would not produce a flower ladder.
- `sellFinishedGoodLot` passes the flat register price to `sellSpotLot` (`markets.ts:179-189`) without calling `settledLotPriceCents` (`market-sale-paths.ts:123-208`), so no grade adjustment occurs at sale at all.
- No flower cull grade is marked unsound (`food-safety.ts:408-416`), so a cull-input bouquet is not blocked at the finishing gate either (`processValueAddedBatch` only checks herd withdrawal at `:549-557`).

## How to fix

1. Carry the source grade onto the output lot: set `grade: source.grade` (or an explicitly derived worst-case grade) at `value-added-processing.ts:678`, and record `sourceGrade` on `ProcessingBatchState` (`:298-314`).
2. Add florist grade keys to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) and a flower-cull unsound grade (`food-safety.ts:408-416`).
3. Route the finished-good sale through `settledLotPriceCents` (`market-sale-paths.ts:123-208`) so the grade-adjusted quote caps the register price (`markets.ts:179-189`).

## Evidence

- `src/farmbench/engine/value-added-processing.ts:298-314,342-376,503-540,612-616,628,678-679`; `engine/grade-discounts.ts:19-64`; `engine/market-sale-paths.ts:123-208,223-238`; `tools/registry/markets.ts:147-189`; `engine/food-safety.ts:408-416`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('process_value_added_batch', { lineId: '<bouquet>', lotId: '<cull-lot>' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: line id unknown (`value-added-processing.ts:511`); if a line existed, output grade would be the profile grade, not the source grade (`:678`). [[lat.md/enterprise-economics#Chains and sale paths]]
