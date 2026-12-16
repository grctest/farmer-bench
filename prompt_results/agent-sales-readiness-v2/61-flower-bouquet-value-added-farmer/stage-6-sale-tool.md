# Stage 6 - Sale tool

- Status: **works**, with a Medium intake gap.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (157-260), `#sell_product` finished branch (917-923), `value-added-processing.ts#finishedGoodSaleGate` (625), `#processValueAddedBatch` (887-1190), `#lotConsumptionBlock` reference.

## What works

- `sell_product` routes a `processed_*` product to `sellFinishedGoodLot`, which requires the engine register price, the origin batch and lineage (`UNKNOWN_LOT`), the lien guard, and `finishedGoodSaleGate` (spoilage, expiry, traceability, withdrawal) before settling through `sellSpotLot` and `recordBuyerSale`.
- The batch output is only produced by `processValueAddedBatch`, which consumes the raw lot through `consumeInventoryQuantity`, posts real labour/energy/packaging cash, and stamps lineage (`processedFromLotId`, batch id).
- Expiry blocks the sale before cash (`EXPIRED_PRODUCT`).

## What is broken

`processValueAddedBatch` does not run the shared `lotConsumptionBlock` on the source lot. Unlike every other outlet, a source with an unsound grade (e.g. `cull`) or an active hold can be converted into a finished good; the output inherits the cull grade but the finished-good outlet does not re-check grade soundness, so it can still be sold (at the cull haircut) instead of being refused. A held/residue lot is also only blocked if a herd withdrawal matches, not by the lot's own hold.

## Fix

At intake, call `lotConsumptionBlock(source, clock, ...)` and refuse with its code and enabling tool before consuming the lot, keeping the existing graded-lot expiry gate.
