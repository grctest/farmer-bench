# Stage 10 - Resale, auction and NAV value

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Sale quote condition once + hours/age + 25% haircut | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents` | source-verified |
| Sale command path | `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; `src/farmbench/tools/registry/machinery.ts` (`sell_machine`) | source-verified |
| Auction 3% + 15,000 c transport | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| 4%/yr age depreciation, 0.4 floor, +/-10% noise | `#auctionRealisedGrossCents`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Relist 7,500 c, reserve gate | `#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`; `src/farmbench/tools/registry/machinery-auction.ts` (`relist_machine_auction`) | source-verified |
| Lien-release gate | `src/farmbench/engine/lender.ts#lienSaleGuard`; `machinery-auction.ts` (`release_lien`) | source-verified |
| No buyer price | auction gross is engine-derived from book/condition/hours/age/noise | source-verified |
| NAV/scoring once | `src/farmbench/engine/scoring.ts` machinery bucket; `#withRecomputedResale` | source-verified |

## Notes

- A leased loader is worth zero in `realisticResaleValueCents`, so leasing cannot mint NAV.
- Auction can fail its reserve; relisting costs 7,500 c and does not bypass the lien gate.
- No auction was run at runtime.
