# Stage 2 - Value-added processing

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` is
  reached live from `src/farmbench/tools/registry/value-added-processing.ts`
  (value-added-processing.ts registry call at 132).
- It consumes the raw kg lot through
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, so the
  source balance is decremented, not copied.
- Output mass never exceeds the line yield ratio, capacity is unit-aware and
  daily-capped, and an already graded or processed lot is refused
  (`lat.md/crop-operations.md#Value-added processing`).
- The source herd is probed for withdrawal at processing time and the inherited
  withdrawal is persisted as `batch.sourceWithdrawalUntilTick`
  (value-added-processing.ts:598-621, 654-663).

## What is broken or missing

- `sourceWithdrawalUntilTick` checks only treatments already on the herd; a
  treatment started *after* processing is caught at sale only through the
  source lot lookup, which fails once the lot is gone (stage 6).
- Batch `sourceLotId` refers to a lot that no longer exists after full
  consumption, so lineage reads depend on the batch record alone.

## Fix

- Persist `sourceHerdIds` on the batch at processing time (not just the withdrawal
  tick) so later sale gates keep the identity after the source lot is removed.
