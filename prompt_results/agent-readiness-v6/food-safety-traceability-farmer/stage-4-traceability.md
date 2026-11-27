# Stage 4: Traceability — food-safety traceability farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Harvest/collection lots through `process_value_added_batch`, `get_value_added_status` and `file_log_entry`; source-lot identity, inherited withdrawal, origin completeness and lineage retention.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `valueAddedToolEntries` (`tools/registry/value-added-processing.ts`); `markets.ts#sellFinishedGoodLot`; records tools | source-verified |
| Provider schema / fallback | Batch action keys registered in fallback table | source-verified |
| Dispatcher validation | Source lot must exist with positive quantity before processing | source-verified |
| Handler | `engine/value-added-processing.ts#processValueAddedBatch`; `engine/postharvest.ts#processHarvestLot` mints graded lots | source-verified |
| Engine mutation | Finished-good lot inherits `processedFromLotId` and source-herd lineage | source-verified |
| Scheduler / Night caller | `engine/market-system.ts` settles due processing; no second lot mint | source-verified |
| Persisted state / invariants | `traceabilityComplete` requires a resolvable origin (`food-safety.ts:310-333`); lot ids unique | source-verified |
| Observation / alert | `get_value_added_status` and `get_food_safety_status` expose lineage and holds | source-verified |
| Ledger / NAV / scoring | Processing cost posted once; finished-good lots enter NAV through inventory | source-verified |

## Positive path

A processed batch inherits its source lot and herd ids, so `matchingWithdrawalActive` and `finishedGoodSaleBlock` can evaluate the real lineage.

## Negative / guard path

A hand-seeded lot with no origin fails `traceabilityComplete` and is refused by `lotConsumptionBlock` with `TRACEABILITY_INCOMPLETE` and `enablingTool:'record_chain_audit'`.

## Exact source citations

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `#finishedGoodSaleGate`
- `src/farmbench/engine/food-safety.ts#traceabilityComplete`, `#finishedGoodSaleBlock`
- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-37-2 (Medium):** `processedProductResiduePossible` (`food-safety.ts:48-51`) recognises only ids starting with `processed_`. A value-added batch carrying any other product id is exempt from both `finishedGoodSaleBlock` and withdrawal inheritance, letting a processed lot bypass the complete-lineage gate.
