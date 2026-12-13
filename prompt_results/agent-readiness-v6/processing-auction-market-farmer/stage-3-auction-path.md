# Stage 3 - Auction path

Does `manage_livestock action=auction` enforce integer head scope, seeded bids/reserve, commission/yardage/shrink, transport welfare, caller-price rejection and immediate cash, and can its net proceeds be compared with the processor?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Handler | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=auction headCount/head` | `registry-livestock-depth.ts#manageLivestockDepth` | - | - | - | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified |
| Head scope | integer, > 0, <= herd head | - | - | - | - | same | source-verified |
| Gate | - | `livestockSaleGate` with `allowImmatureLiveSale: true` | - | - | - | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Lot hold | - | `lotFoodSafetyBlock` on the cull product lots | - | - | - | `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock` | source-verified |
| Base value | - | `auctionBookValueCentsPerHead(herd, catalog, genetics)` + genetics book adjustment | - | - | - | `src/farmbench/engine/livestock-processing.ts` | source-verified |
| Seeded bids | - | `auctionBidsAtSpread(..., AUCTION_BID_SPREAD_FRACTION)` (0.16) | `markets` stream | - | - | `src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION`, `#auctionBidsAtSpread` | source-verified |
| Fees/shrink | - | `auctionFeeSchedule` (base commission bps, loyalty discount, premium channel, yardage), `cullSettlementCents` (commission, shrink, transport multiplier) | - | - | net cash | `#auctionFeeSchedule`, `#cullSettlementCents` | source-verified |
| Reserve/unsold | - | `auctionSale`: no bids -> `NO_BIDS`; best bid < reserve -> `RESERVE_NOT_MET`, cash untouched | - | - | - | `#auctionSale` | source-verified |
| Transport | - | transport welfare settles payout; caller transport keys are read only through the welfare model | - | - | - | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified |
| Caller price | - | bid/reserve/commission/shrink caller values echoed as ignored (`AUCTION_RESERVE_FRACTION` 0.85 of book, `AUCTION_SHRINK_PCT` 2.5) | - | - | - | same | source-verified |

## Assessment

The auction path is engine-priced with seeded bids, a state-derived reserve, engine fees and a no-sale path that leaves cash and head untouched. Net proceeds are returned in the result, so the agent can compare against the processor's receivable. No finding at this stage.
