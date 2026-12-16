# Stage 5 - Inventory consumption

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/storage-state.ts` owns the lot list;
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
  decrements a named lot's quantity and is used by independent settlement
  paths: `value-added-processing.ts` batch processing, `markets.ts:1053` sale,
  `forage.ts:821/853` feed/burn, `flower-enterprise.ts:731` disposal and
  `diversified-enterprises.ts:1546` energy conversion.
- Over-consumption is rejected: callers check the held quantity first and the
  helper removes a lot at zero quantity rather than leaving a negative balance
  (see `lat.md/crop-operations.md#Hauling and storage`: zero-quantity lots are
  dropped).
- Sale reservation keeps promised bushels unavailable
  (`src/farmbench/engine/market-sale-paths.ts#haulReservedQuantity`,
  `cropShareReservedQuantity`).

## What is broken or missing

- The helper's contract is split across call sites: some callers pre-check, some
  rely on removal-at-zero. There is no single returned error for "requested more
  than held"; a caller that forgets the pre-check can settle a partial amount
  silently.
- Unit awareness lives at the sale boundary (`sellSpotLot`), not in
  `consumeInventoryQuantity`, so a caller can consume kg against a bushel lot if
  it passes the wrong unit.

## Fix

- Make `consumeInventoryQuantity` return `{ inventory, consumed, shortfall }`
  and refuse (or surface) a shortfall; assert the lot unit at the helper.
