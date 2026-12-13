# Stage 2 - Value-added processing

Prompt stage 2: trace `processValueAddedBatch`; does one input lot become one
output and get consumed exactly once?

## What works

`processValueAddedBatch` (`src/farmbench/engine/value-added-processing.ts:724-1009`)
has a live caller: the `process_value_added_batch` tool
(`tools/registry/value-added-processing.ts:111-165`, call at `132`). It is a
real transforming action:

- **Preconditions**: an owned line (`730-733`), a source lot with positive
  quantity (`735-738`), an accepted product via `inputProductId`/`inputAliases`
  (`748-757`), no active herd withdrawal for the lot's source herd
  (`758-775`), remaining per-line daily capacity (`777-798`), a batch-record
  slot (`790-792`), cash for labour+energy+packaging (`832-840`) and a positive
  provenance value (`845-849`).
- **Consumption**: `consumeInventoryQuantity(state.inventory, lotId, consumedUnits)`
  (`879-883`). The helper removes the lot entirely when fully consumed and
  pro-rates value otherwise (`engine/storage-logistics.ts:885-925`). No
  zero-quantity lot is left behind.
- **Output**: exactly one new lot `VAL-LOT-<line>-<year>-<day>-<seq>` with
  `productId: processed_<kind>`, `quantity: outputKg`, a value equal to the
  consumed source value plus any weaned premium plus the posted cost, and
  `processedFromLotId` lineage (`942-960`).
- **Settlement**: only the transformation cost crosses the ledger (inventory
  debit / cash credit), and cash is reconciled from the ledger
  (`905-935`, `960-966`).
- **Bounded records**: `MAX_PROCESSING_BATCHES` = 24 active batches
  (`value-added-processing.ts:292`), and `batchSequence` is a high-water mark
  so a pruned batch id is never reused (`583-584`, `968-1005`).
- **Capacity once per day per line**: `processedDayKey`/`processedTodayKgByLine`
  reset on a new day and are clamped to the profile capacity (`777-798`,
  `968-1005`); `get_value_added_status` reports the same counter
  (`tools/registry/value-added-processing.ts:213-219`).

## What is broken or missing

- **The status readout overstates sellable value (OF-03).** The processing
  itself is correct, but `get_value_added_status` ignores `WITHDRAWAL_ACTIVE`
  and `TRACEABILITY_INCOMPLETE` when computing expected revenue
  (`tools/registry/value-added-processing.ts:249-257` vs
  `finishedGoodSaleGate` `engine/value-added-processing.ts:517-572`).
- **The output lot has no persisted shelf-life stamp of its own.** Shelf life
  lives only on the batch record (`887-907`), so once the batch is
  pruned (its output lot left inventory) a re-minted lot id could not be
  cross-checked against a batch. In practice the id includes the sequence
  high-water, so this is an auditability note rather than a double-mint.
- No other gap found: the source cannot be reprocessed after full consumption
  (the lot is gone), and a partial source can - which is correct per-unit
  consumption, not a double mint.

## Fix

- Compute the status `expectedRevenueCents` from `finishedGoodSaleGate` and
  publish the block code + enabling tool when blocked (OF-03).
- Optionally stamp `shelfLifeDays`/`producedOrdinal` on the finished lot so its
  sale gate does not depend on the batch record surviving.
