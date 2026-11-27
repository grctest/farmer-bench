# Stage 4: Traceability — food-safety-traceability-farmer

## Stage verdict

Partially functional (lot lineage real; overbroad finished-good withdrawal — source-verified)

## Scope

Harvest/collection lots through `process_value_added_batch`, `get_value_added_status` and `file_log_entry`; source-lot identity, inherited withdrawal, origin completeness and lineage retention.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `process_value_added_batch`, `get_value_added_status` (`value-added-processing`, M/A/E/*) and `file_log_entry` (`documents`, M/A/E) | source-verified |
| Provider schema / fallback / aliases | Handlers read sourceLotId/batchId/action/target/note; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/idempotency/validation; unknown source lot returns `UNKNOWN_LOT` | source-verified |
| Handler | `processValueAddedBatch` → `consumeInventoryQuantity`, mints graded finished lot with `processedFromLotId`; `traceabilityComplete` checks origin | source-verified |
| Engine mutation | `finishedGoodSaleBlock` gates processed lots on withdrawal and traceability; `sellFinishedGoodLot` enforces them | source-verified |
| Scheduler / Night caller | `advanceProcessingNight` applies shelf-life haircuts once per Night via the shared domain pass | source-verified |
| Persisted state / invariants | Value-added lines/batches bounded by `assertValueAddedState`; origin fields persist on the lot | source-verified |
| Observation / alert | `get_value_added_status` and `buildObservation.valueAdded` expose line/batch counts and spoiled batches | source-verified |
| Ledger / NAV / scoring | Processing charges labour/energy; finished lot value enters inventory/`computeNav` and sale cash | source-verified |

## Positive path

A raw milk lot processed into cheese inherits `processedFromLotId`, passes `traceabilityComplete`, and ages to a finished lot with a grade-based sale price.

## Negative / guard path

A zero-quantity raw lot is rejected before processing; a lot with no origin is `RESIDUE_REJECTED` at sale; an unrelated herd's withdrawal currently blocks every processed sale (M-37-3).

## Exact source citations

- src/farmbench/engine/value-added-processing.ts#processValueAddedBatch#finishedGoodSaleGate
- src/farmbench/engine/food-safety.ts#traceabilityComplete#finishedGoodSaleBlock
- src/farmbench/engine/postharvest.ts#processHarvestLot

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-37-3 (Medium)** — Processed withdrawal gate is species-agnostic.
