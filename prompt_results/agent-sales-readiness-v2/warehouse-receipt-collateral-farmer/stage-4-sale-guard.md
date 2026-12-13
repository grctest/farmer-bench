# Stage 4 - Sale guard

Question: does `lienSaleGuard` block `sell_spot` and every other outlet on a pledged lot
with an `enablingTool`, and does a forged release argument stay ineffective?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Guard | engine | `lienSaleGuard` -> `lienSaleDecision` | `src/farmbench/engine/lender.ts:846-873` | source-verified |
| Decision | shared | `pledgedSaleAllowed(pledged, release)` | `src/farmbench/engine/lender.ts:952-964` | source-verified |
| Enabling tool | shared | `pay_off_lien` or `release_lien` from payoff marker | `src/farmbench/engine/lender.ts:866-872` | source-verified |
| Lot status | read | `lienSaleStatusForLot` (blocked, payoffReady, releaseRequired) | `src/farmbench/engine/lender.ts:901-922` | source-verified |
| `sell_spot` | tool | guard on `resolvedLotId` and crop, then settles `sellSpotLot(lot.id)` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:222-240`, `:752-776` | source-verified |
| Elevator/order spot | engine | `lienSaleGuard(applications, lot.id)` | `src/farmbench/engine/market-system.ts:1562` | source-verified |
| Direct channel | tool | `lienSaleStatusForLot(state, lot.id)` | `src/farmbench/tools/registry/market-channels.ts:781`, `:815`, `:1007` | source-verified |
| Forward delivery | engine | per-lot guard, blocked lots skipped | `src/farmbench/engine/marketing-contracts.ts:1163-1172` | source-verified |
| Equipment sale/auction | tool | guard on `machineId` | `src/farmbench/tools/registry/machinery.ts:1506-1510`; `machinery-auction.ts:183`, `:415` | source-verified |
| Livestock product sale | tool | **no lien reference** | `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-1700` (grep: no `lien`) | source-verified |
| Donation | tool | **no lien reference** | `src/farmbench/tools/registry/community.ts:1380-1600` | source-verified |
| Forged release | tool args | no tool takes a release/consent flag; release is a marker | `src/farmbench/tools/registry/finance-credit.ts:895-990` | source-verified |

## What works

- The guard key is the persisted lot id and it is applied at the grain sale outlets
  (`sell_spot`, elevator/order spot, direct channels, forward delivery) and at equipment
  sale/auction, each returning `SALE_REQUIRES_LIEN_RELEASE` with an enabling tool.
- Release is not an argument: no sale tool accepts a caller "released" flag, so a forged
  release cannot be passed. Only the persisted `lien_release:` marker (written by
  `release_lien` after a payoff) clears the guard.
- `lienSaleStatusForLot` gives one badge (pledged, payoffReady, releaseRequired,
  saleBlocked) that the direct-channel and logistics outlets share.

## What is broken or missing

- **`sell_spot` can guard one lot and settle another.** When no `lotId` is passed, the guard block picks the first inventory lot of the crop (`markets-tool-sell-spot.ts:226-233`), but the settling lot is chosen later with delivery-aware preference for an elevator/destination lot (`:404-417`). If the first lot is unpledged and a later same-crop lot is pledged, the guard passes and the pledged lot settles. This is the central lien-lock invariant failing on the main grain outlet.
- **Several lot-consuming outlets never consult the lien gate.** `sell_product` (eggs, milk, meat, honey, wool), `donate`, feed/seed consumption and processing remove or reduce inventory without any pledge check (`registry-livestock-sales.ts` has no `lien` reference; `community.ts` donation likewise). A receipted and pledged egg lot can be sold for cash while the pledge marker remains, because `record_warehouse_receipt` accepts any lot (`lender.ts:169-189`).
- **Machinery pledging is aliasable.** A machine can be pledged by `equipmentId` while the sale guard checks `machineId` (`lender.ts:715-719` vs `machinery.ts:1506-1510`), so the sale is not blocked; two machines sharing an equipmentId also share one collateral id.
- **The guard is advisory on paths that do not call it.** `LIEN_LOCK_MODE` is `memo_only` with no Night sweep (`transaction-friction.ts:376-392`), so coverage is exactly "did this handler remember to call the guard".

## Verdict for this stage

Partially functional: the guard is real and well-structured on the outlets that call it, but one outlet can check the wrong lot, several outlets omit it, and machinery ids are inconsistent.

## Fixes

1. In `sell_spot`, resolve the settling lot once (the same `preflightLot`/`lot` used later) and run the guard on that id only; never guard a fallback lot that differs from settlement.
2. Add `lienSaleStatusForLot` to `sellLivestockProduct`, donation, feed/seed consumption and every other inventory-reducing path, or centralize the check in the shared lot-consumption helper.
3. Canonicalize collateral ids (stage 3) and make every guard use the canonical key.
4. Add a Night reconciliation (or a test) that every inventory-reducing tool path calls the guard.

## Regression scenarios

- Positive: a pledged corn lot is refused at `sell_spot`, `sell_direct`, forward delivery and elevator settlement with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool`.
- Negative: an unpledged lot of the same crop is sellable while another lot is pledged; after a release it becomes sellable.
- Negative: selling a pledged egg or donating a pledged grain lot is refused before inventory changes.
