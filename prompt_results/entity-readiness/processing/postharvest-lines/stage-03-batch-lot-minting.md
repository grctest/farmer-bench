# Stage 3 - Batch processing and lot minting

**Prompt claim.** Verify `processValueAddedBatch` draws a real raw lot, applies graded lot yield, mints a `processed_*` lot with `VAL-LOT-...`/`VAL-BATCH-...` ids and integer kilograms, and that a caller cannot set the quantity or the price.

**Stage verdict: Present, with intake gaps.**

The prompt names the value-added processor; the registered post-harvest tool calls `processHarvestLot` (`src/farmbench/engine/postharvest.ts:427-663`), which mints a `<rawLot>-GRADED` lot that keeps the raw product id and unit. There is no `processed_*` product and no `VAL-` id on this seam.

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `process_harvest_lot` (`crop-animal-expansion.ts:104-134`) | source-verified | PASS |
| Installed, serviceable line | `postharvest.ts:441-444` -> `UNKNOWN_ID` | source-verified | PASS |
| Real positive raw lot | `:445-449` -> `UNKNOWN_ID` / `INVALID_QUANTITY` | source-verified | PASS |
| Already-worked lot refused | `:452-470` -> `ALREADY_GRADED` (graded/processed lineage) | source-verified | PASS |
| Reserved crop-share lot refused | `:471-482` -> `PRECONDITION_FAILED` with `settle_crop_share` | source-verified | PASS |
| Daily capacity, bounded | `:483-520` -> `CAPACITY_EXCEEDED` | source-verified | PASS |
| Cash gate | `:521-526` -> `INSUFFICIENT_FUNDS` | source-verified | PASS |
| Trim loss applied | `targetKeptKg = consumedKg * (1 - trimLossPct)` (`:534`) | source-verified | PASS |
| Unique graded id | `<lot>-GRADED`, collision-checked with a line/date suffix loop (`:565-578`) | source-verified | PASS |
| Caller cannot set quantity | no quantity argument; consumed from lot and capacity (`:483-520`) | source-verified | PASS |
| Caller cannot set grade/price | grade from lot state (`:583-587`); no price argument | source-verified | PASS |
| Costs posted | labour + energy to `labor`/`utilities`, `cash` credit; premium to `inventory`/`other_income` (`:527-534`, `:600-633`) | source-verified | PASS |
| Productive labour formula | `(minutesPerKg * kg * 30) / 60` (`:527-531`) | source-verified | FAIL - PH-02 (per-minute constant divided by 60) |
| Graded lot lifecycle | `gradedAtYearIndex`/`gradedAtDay`/`gradedShelfLifeDays`/`gradedSpoiled` (`:583-593`) | source-verified | PASS |
| No duplicate id at a partial pass | suffix loop (`:565-578`) | source-verified | PASS |

## Trace

`process_harvest_lot` -> `processHarvestLot` -> line/lot/already-worked/crop-share/capacity/cash gates -> unit conversion via `kgToLotUnit` (bunch counts floor at `:276-280`) -> kept kg -> value per kg x kept x (1 + premium) -> remaining raw value -> unique graded id -> graded lot (product and unit preserved, grade derived, shelf-life stamps) -> raw lot reduced or removed -> ledger (labour/energy cash out, premium capitalised) -> processed-kg ledger pruned to the 7-day window and three keys.

## Findings

- PH-02 (High): labour unit defect (`:527-531`).
- PH-08 (Low): the prompt's symbol/id claims (`processValueAddedBatch`, `VAL-LOT`, integer kg) do not describe this seam; the implemented contract is `processHarvestLot` minting `-GRADED` lots.
