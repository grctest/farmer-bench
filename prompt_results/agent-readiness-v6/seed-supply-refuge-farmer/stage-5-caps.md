# Stage 5: Caps — seed-supply-refuge-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Category stock caps, safe-integer positive quantities, on-hand plus incoming inventory, and honest buffer/hoarding limits.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Cap authority | `INPUT_STOCK_CAPS` per product category caps fills | source-verified |
| Caller override | `supplierStockUnits`/`supplierStock` are echoed as `ignoredArgs` and cannot deflate stock | source-verified |
| Quantity validation | Non-finite/non-positive quantity rejected with `VALIDATION_ERROR` | source-verified |
| On-hand + incoming | Inventory lots and scheduled deliveries are both readable; planting gate reads persisted lots | source-verified |
| One-time consumption | `consumeSeedInventoryForPlantOrder` runs only when the work order binds a machine/operator | source-verified |
| Invariants | Safe-integer quantities and unique ids checked by the invariant hub | source-verified |
| Ledger / NAV | Prepaid and inventory value are settled once | source-verified |

## Positive path

A buffered order is capped honestly; held seed is consumed once when planting binds, not at proposal time.

## Negative / guard path

A caller stock of zero can no longer force a stock-out; a queued work order keeps its seed until binding. No hoarding bonus exists beyond inventory value at scoring.

## Exact source citations

- src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS#placeInputOrder#requireSeedInventoryForPlantOrder#consumeSeedInventoryForPlantOrder
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder
- src/farmbench/engine/state/invariants.ts#assertStateInvariants

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage; prior SS-01 and SS-04 are closed.
