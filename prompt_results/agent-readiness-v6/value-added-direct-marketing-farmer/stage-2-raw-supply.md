# Stage 2 — Raw supply

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock action=collect` (`livestock.ts`), `store_grain`/`manage_storage` (`storage.ts`), `process_harvest_lot` (`crop-animal-expansion.ts`) — one entry each (source-verified) |
| Reachable | Pass | Catalogued raw products (`milk`, `produce`, `meat`, flowers), units and inventory (source-verified) |
| Executed | Pass | `processHarvestLot` consumes `consumedUnits` from the source lot and mints a graded lot (source-verified) |
| Effective | Pass | `PRODUCE_INPUT_IDS`/`FLOWER_INPUT_IDS`/`MEAT_INPUT_IDS` and `rawLotQuantityKg` gate accepted inputs and kg conversion (source-verified) |
| Observable/recoverable | Pass | `UNKNOWN_ID`, `INVALID_UNIT`, `NON_ORNAMENTAL_LOT`, `CAPACITY_EXCEEDED` codes (source-verified) |
| Settled/durable | Pass | `consumeInventoryQuantity` (`storage-logistics.ts:481`) mutates inventory once (source-verified) |
| Repeatable/economical | Pass | Remainder of a partially consumed lot persists (source-verified) |

## Trace

`processValueAddedBatch` (`engine/value-added-processing.ts:578`) accepts only catalogued raw ids/aliases via `rawInputProductId` plus `PROCESSING_LINES[kind].inputAliases`, converts to kg with `rawLotQuantityKg`, and rejects a second batch on a still-live source lineage with `DUPLICATE_BATCH`. `processHarvestLot` (`engine/postharvest.ts:397`) requires a real line, integer positive lot quantity, kg unit mapping, trim loss and positive kept units, and calls `consumeInventoryQuantity` for the consumed amount only. The public tool description names `manage_livestock collect (product=milk, unit=kg)` as the raw-milk path. No runtime probe was run.
