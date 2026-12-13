# Stage 2 - Raw supply

Can the agent obtain real raw lots with identity, grade, units, provenance and
withdrawal state - rather than arbitrary lots?

**Stage verdict: functional for harvested crop/flower lots; the livestock collect path is documented but only partially traced in this pass.**

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - harvest | `harvest_field` work orders mint real crop lots (`src/farmbench/engine/crop-completion-harvest.ts`) | source-verified | pass |
| Exposed - livestock collect | `manage_livestock action=collect` with `product=milk` or a lb-meat product and `unit=kg` is documented as the raw milk/meat supply path in `process_value_added_batch`'s description (`registry/value-added-processing.ts:111`) | source-verified (description) | partially verified |
| Exposed - storage | `store_grain`/`manage_storage` registered through the storage registry | source-verified | pass |
| Reachable - accepted inputs | the processing gate accepts `rawInputProductId(source.productId)` or a published alias: milk for cheese/butter; produce ids for canning/freezing; meat ids for curing; flower ids for bouquet/wreath/dried (`PROCESSING_LINES`, `rawInputProductId`, `PRODUCE_INPUT_IDS`, `MEAT_INPUT_IDS`, `FLOWER_INPUT_IDS`) | source-verified | pass |
| Reachable - units | `rawLotQuantityKg` converts kg, lb and cwt; flower bunches convert through the catalog net weight (`flowerBunchesToPounds`) and a non-flower bunch basis is 0 | source-verified | pass |
| Reachable - withdrawal | `matchingWithdrawalActive` probes only the source lot's herd, and `sourceWithdrawalUntilTick` records the inherited withdrawal on the batch; an active withdrawal returns `WITHDRAWAL_BLOCKED` before any mutation | source-verified | pass |
| Effective - lot identity | the batch records `sourceLotId`, `sourceProductId`, `sourceWithdrawalUntilTick`, `withdrawalCheckedTick`, produced date | source-verified | pass |
| Effective - provenance | a source lot with non-positive `valueCents` is refused with `NO_PROVENANCE`; the finished lot value is the consumed source value plus posted costs (no register-price margin at booking) | source-verified | pass |
| Observable | status tools show the source lot for a blocked finished lot and remaining source quantity in the process result | source-verified | pass |
| Settled / durable | source lot is decremented through `consumeInventoryQuantity` and persists; partial intake leaves the remainder | source-verified | pass |

## Trace

- Public tools: `harvest_field`, `manage_livestock action=collect`,
  `store_grain`/`manage_storage`, then `process_value_added_batch`.
- Handler: `processValueAddedBatch` (`src/farmbench/engine/value-added-processing.ts:724`).
- Engine: `rawInputProductId`, `rawLotQuantityKg`, `matchingWithdrawalActive`,
  `sourceWithdrawalUntilTick`, `consumeInventoryQuantity`
  (`src/farmbench/engine/storage-logistics.ts`).
- Persisted state: inventory lots (product, unit, quantity, grade, value,
  `sourceHerdId`, `sourceLotId`/`processedFromLotId`), `extendedSystems.valueAdded`.
- Ledger/NAV: source lot value stays in the inventory account; only transformation
  cost crosses the ledger.

## Notes

- The processing gate never accepts an arbitrary product: it must map to a line input
  id or be an alias.
- The collect tool itself was not re-traced line by line in this pass; the processing
  side's acceptance and withdrawal checks are source-verified.
