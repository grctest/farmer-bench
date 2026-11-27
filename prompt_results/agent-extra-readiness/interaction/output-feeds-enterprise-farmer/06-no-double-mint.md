# Stage 6 — No-double-mint

## Question

Can the processed output be sold again as the original lot, or can the source be reprocessed?

## Intended contract (docs)

`lat.md/crop-operations.md#Value-added processing` says a raw kg lot is consumed through `consumeInventoryQuantity` and one graded finished lot is minted with `processedFromLotId`; `sell_direct`/`sell_product` accept `processed_*` lots at engine prices. `lat.md/design-decisions.md#Gameability resistance` requires that free wins be removed.

## What works

- `--seed 1` dispatcher probe (`probe-loop2.ts#noDoubleMint`): after `build_processing_line` and `process_value_added_batch` on `LOT-MILK-2`, the output was `VAL-LOT-…` with `productId processed_cheese`, `quantity 11`, `processedFromLotId LOT-MILK-2`; source `quantity 0`.
- `process_value_added_batch` on the same source a second time → `INVALID_QUANTITY` (source check at `src/farmbench/engine/value-added-processing.ts:350`). `sell_direct {crop:'processed_cheese', quantity:11}` → `OK` +93,500c; the identical second sale → `INSUFFICIENT_INVENTORY` with `available: 0` (`src/farmbench/tools/registry/market-channels.ts#sell_direct:307-322` selects lots by `productId` and `quantity > 0`).
- `sell_direct {crop:'milk', quantity:1}` on the consumed source → `INSUFFICIENT_INVENTORY` with `available: 0`. `src/farmbench/engine/markets.ts#sellSpotLot:409-418` also rejects a lot with `quantity <= 0`. So neither the output nor the source can be settled twice, and the output cannot be passed off as the original product.
- `get_value_added_status` exposes each finished lot's `processedFromLotId` and `expectedRevenueCents`, giving the agent a reconciliation hook; `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` validates the batch records.

## What is broken or missing for an AI agent

- The no-double-mint guarantee is enforced only by `quantity > 0`, not by provenance. `consumeInventoryQuantity` leaves the source row at quantity 0 (Stage 5), so if any future sale path selects a lot by `lotId` without the `quantity > 0` check, the zero-qty source becomes a re-sellable handle. The public surface currently offers no `processedFromLotId`-based console to audit provenance; the agent must read raw state via `get_value_added_status` to see the link.
- `finishedGoodPriceCentsPerKg` prices solely off the `processed_` prefix (`value-added-processing.ts:133-141`); a lot whose `productId` merely starts with `processed_` is accepted at the register price without verifying a matching batch record. A crafted `processed_cheese` lot would settle even though no source was consumed. This is a theoretical mint seam on the settlement side even though the live probe found no such lot.
- The two zero-qty rows left after process + sale (`LOT-MILK-2`, `VAL-LOT-…`) remain visible in `get_inventory` and NAV lines, so `available: 0` reconciliation is correct but noisy.

## Fix

1. Enforce provenance at settlement: in `sell_direct`/`sell_product` finished-good branches, require a matching `state.extendedSystems.valueAdded.batches[].outputLotId` with `!spoiled` before applying `finishedGoodPriceCentsPerKg`; reject otherwise with `UNKNOWN_LOT`.
2. Remove fully consumed lots (Stage 5 fix) so `quantity > 0` is not the only barrier to re-sale.
3. Add a regression test that a hand-inserted `processed_cheese` lot with no batch record is rejected, and keep the existing reprocess/second-sale assertions.

## Evidence citations

`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:338`, `#finishedGoodPriceCentsPerKg:133`; `src/farmbench/tools/registry/market-channels.ts#sell_direct:307-322,549`; `src/farmbench/engine/markets.ts#sellSpotLot:376,409-418`; `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status:74-95`; `--seed 1` probe fields `noDoubleMint.reprocess`, `.sale1`, `.sale2`, `.sourceSale`, `.sourceLotQuantity`, `.zeroQtyLots`.
