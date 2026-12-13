# Stage 10 - Resale, auction and NAV value

Verdict: **Fully functional** (source-verified), with RT1-01 on the used basis.

## Claim under test

`sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` price
through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and
`auctionSettlement`; 3% commission + 15,000c transport; ~4%/yr depreciation floor 0.4; +/-10%
noise; 7,500c relist; lien gate; posts once; no caller price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Resale / realistic | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (541-559), `#realisticResaleValueCents` (618-634) | source-verified |
| Auction gross | `#auctionRealisedGrossCents` (2032-2090) | source-verified |
| Age 4%/yr floor 0.4 | `#AUCTION_AGE_DEPRECIATION_PER_YEAR` (1913), `#AUCTION_MIN_AGE_FACTOR` (1915) | source-verified |
| Noise +/-10% | `#AUCTION_MARKET_NOISE_PCT` (1904), applied 2070-2085 | source-verified |
| Commission/transport | `#AUCTION_COMMISSION_RATE` (1899), `#AUCTION_TRANSPORT_CENTS` (1901), `#auctionSettlement` (2183-2210) | source-verified |
| Relist 7,500 | `#AUCTION_RELIST_COST_CENTS` (1907); `src/farmbench/tools/registry/machinery-auction.ts#relist_machine_auction` (351-495) | source-verified |
| Lien gate | `machinery-auction.ts` 183-196, 415-428 via `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |
| Leased barred | `machinery-auction.ts` 49-53, 395-403 | source-verified |
| No caller price | no price argument; hammer from persisted identity/seed | source-verified |

## Notes

RT1-01 belongs here economically: the used asking price (3,675,000c) exceeds the day-0 NAV basis
(1,522,500c), so resale can never recover it. See stage 1.
