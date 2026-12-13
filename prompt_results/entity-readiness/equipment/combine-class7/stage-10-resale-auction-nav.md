# Stage 10 - Resale, auction and NAV value

Verdict: **Fully functional** (source-verified), with C7-01/C7-05 on valuation.

## Claim under test

`sell_machine`/`list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` price
through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and
`auctionSettlement`; 3% + 15,000c; 4%/yr floor 0.4; +/-10% noise; 7,500c relist; lien gate; posts
once; no caller price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Resale/realistic | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (541-559), `#realisticResaleValueCents` (618-634) | source-verified |
| Auction gross | `#auctionRealisedGrossCents` (2032-2090) | source-verified |
| Age/floor/noise | `#AUCTION_AGE_DEPRECIATION_PER_YEAR` (1913), `#AUCTION_MIN_AGE_FACTOR` (1915), `#AUCTION_MARKET_NOISE_PCT` (1904) | source-verified |
| Commission/transport | `#AUCTION_COMMISSION_RATE` (1899), `#AUCTION_TRANSPORT_CENTS` (1901), `#auctionSettlement` (2183-2210) | source-verified |
| Relist 7,500 | `#AUCTION_RELIST_COST_CENTS` (1907); `src/farmbench/tools/registry/machinery-auction.ts#relist_machine_auction` (351-495) | source-verified |
| Lien gate | `machinery-auction.ts` 183-196, 415-428 via `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |
| Leased barred | `machinery-auction.ts` 49-53, 395-403 | source-verified |
| No caller price | no price argument; hammer from persisted identity/seed | source-verified |

## Notes

C7-05 belongs here: the starting unit's 5,500,000c stamped value is consumed by NAV (scoring.ts 814-816) but is not reproducible from the appraisal function, so the first condition write reprices it to ~825,000c. See stage 1.
