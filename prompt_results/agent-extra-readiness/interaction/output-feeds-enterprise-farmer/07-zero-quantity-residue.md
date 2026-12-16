# Stage 7 - Zero-quantity residue

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `processHarvestLot` rejects a zero-quantity raw lot before processing
  (`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`).
- `consumeInventoryQuantity` removes a lot when its balance reaches zero, so
  processing does not leave an unsellable zero-quantity source lot
  (`src/farmbench/engine/storage-logistics.ts`; also stated for stored-crop
  shrink in `advanceStoredCropQuality`).
- Expired graded and finished lots are removed by their disposal paths with a
  posted write-off (`disposeExpiredGradedLot`,
  `disposeExpiredFinishedGood`), freeing batch capacity.

## What is broken or missing

- A lot with a tiny positive residual (partial capacity pass) is deliberately
  kept so the remainder can be processed later; if the agent never returns, it
  lingers until expiry/disposal. That is a residue by neglect, not by bug.
- No invariant asserts "no zero-quantity lot exists", so a bug in any consumer
  could persist one.

## Fix

- Add an invariant to the hub that every inventory lot has positive quantity (or
  a documented zero-allowed flag), so residue from any consumer fails at the
  phase boundary.
