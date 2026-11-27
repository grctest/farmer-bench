# Stage 2 — Intake and capacity (`flower_grading_line`)

Verdict: **partially functional** (only generic flower lots reach adjacent lines). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Crop gate | `FLOWER_INPUT_IDS = {cut_flowers, sunflower_flowers}`; `rawInputProductId` maps both to `flower` | `engine/value-added-processing.ts:217–244` |
| Bunch conversion | `rawLotQuantityKg` converts `FLOWER_SALE_UNIT` bunches via catalog net weight per bunch | `value-added-processing.ts:252–274` |
| Postharvest intake | `processHarvestLot` rejects non-flower lots on `flower_grading` with `NON_ORNAMENTAL_LOT` | `engine/postharvest.ts:417–420` |
| Capacity | `PROCESSING_LINES.bouquet.capacityKgPerDay = 160` (kg, not bunches); `POSTHARVEST_LINES.flower_grading.capacityKgPerDay = 300` | `value-added-processing.ts:146–158`; `postharvest.ts:81–91` |
| Intake fidelity | `processValueAddedBatch` records `sourceLotId`, `sourceProductId`, grade inherited from source | `value-added-processing.ts:708–771` |
| Over-capacity | remaining capacity clamp returns `CAPACITY_EXCEEDED` | `value-added-processing.ts:644–659`; `postharvest.ts:434–439` |
| No grade gate | A cull flower lot is accepted by the bouquet line identically to a florist_a lot | `value-added-processing.ts:610–619` |

## Complete trace

- **Tool/schema**: `process_value_added_batch { lineId, lotId }` (grade/price/value keys are ignored and echoed); `process_harvest_lot { lotId, lineId }`.
- **Reachability**: requires an installed bouquet or `flower_grading` line, a flower inventory lot in bunches, cash for labour/energy, and remaining kg capacity.
- **Execution**: consumes real units and mints `VAL-LOT-…` (`processed_bouquet`) or `-GRADED` lot; partial intake leaves the raw lot alive.
- **Scheduler/Night**: no work order; capacity counters are per-day.
- **Persisted state/invariants**: batches/lots persisted; id collisions avoided.
- **Observation**: `get_value_added_status` and `get_postharvest_status` disclose capacity and lot ids.
- **Ledger/NAV**: labour/energy posted from source truth.
- **Exact fix**: add a `capacityBunchesPerDay` field and require graded/packed input for `flower_grading_line` intake in `engine/value-added-processing.ts#processValueAddedBatch`; reject a raw or cull bunch with `UNGRADED_INPUT`.
- **Positive regression**: a graded florist_a bunch in bunches is accepted up to the bunch boundary and a second over-capacity pass returns `CAPACITY_EXCEEDED`.
- **Negative regression**: a cull or ungraded bunch returns `UNGRADED_INPUT` with unchanged state.
