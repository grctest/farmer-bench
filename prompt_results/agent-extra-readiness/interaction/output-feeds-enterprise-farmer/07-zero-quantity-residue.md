# Stage 7 - Zero-quantity residue

Prompt stage 7: check that processing does not leave an unsellable
zero-quantity lot that inflates inventory or blocks sales.

## What works on the processing paths

- `consumeInventoryQuantity` removes a lot when it is fully consumed
  (`storage-logistics.ts:906-908`) and never returns a zero-quantity row. Every
  named processing path goes through it: value-added processing
  (`value-added-processing.ts:879`), digestate application
  (`diversified-enterprises.ts:1565`) and spot sales (`markets.ts:1052`).
- `processHarvestLot` rebuilds inventory by hand but drops the raw lot when
  fully consumed (`postharvest.ts:585-595`); a partial lot keeps a positive
  quantity.
- `processValueAddedBatch` also refuses a source with non-positive quantity up
  front (`value-added-processing.ts:735-738`), so a residue lot cannot be
  re-minted from zero.
- Expired finished goods stay at positive quantity on purpose, marked spoiled
  and blocked from sale with `EXPIRED_PRODUCT`
  (`value-added-processing.ts:517-548`); the disposal tool removes both lot and
  batch (`disposeExpiredFinishedGood`, `1111-1215`). That is a designed
  disposal workflow, not a phantom lot.

## Adjacent observation (not on the named flow)

`tools/registry/manure.ts:60-84` retires an already-settled manure lot by
setting `quantity: 0, valueCents: 0` instead of removing it. The row is
transient: the Night `advanceStoredCropQuality` pass ends with
`next.filter((lot) => lot.quantity > 0)` (`engine/crop-quality.ts:1591`, called
from `agronomy.ts:2150`). The inventory invariant does not bound quantity
(`state/invariants-foundation.ts:141-152`), so within a day a zero-quantity row
can exist and is permanently unsellable (`sellBulkLot` returns
`ALREADY_SETTLED` for it) - but it does not block other lots, and it is gone by
the next Night.

## Verdict

No zero-quantity residue on the value-added, post-harvest, digestate or energy
paths. If strictness is wanted, the manure retirement should `filter` the lot
out like `consumeInventoryQuantity` does, and the inventory invariant could
require `quantity > 0`.
