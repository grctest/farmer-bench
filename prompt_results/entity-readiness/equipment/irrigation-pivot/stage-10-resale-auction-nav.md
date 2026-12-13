# Stage 10 - Resale, auction and NAV value

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Sale quote condition once + hours/age + 25% haircut | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents` | source-verified |
| Sale path | `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; `src/farmbench/tools/registry/machinery.ts` (`sell_machine`) | source-verified |
| Auction 3% + 15,000 c transport | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| 4%/yr age depreciation, 0.4 floor, +/-10% noise | `#auctionRealisedGrossCents`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Relist 7,500 c, reserve gate | `#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`; `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Lien-release gate | `src/farmbench/engine/lender.ts#lienSaleGuard`; `machinery-auction.ts` (`release_lien`) | source-verified |
| No buyer price | auction gross is engine-derived from book/condition/hours/age/noise | source-verified |
| NAV/scoring once | `src/farmbench/engine/scoring.ts` machinery bucket; `#withRecomputedResale` | source-verified |

## Notes

- A leased pivot is worth zero in `realisticResaleValueCents` (no equity); this entity has no lease path anyway (`LEASE_UNAVAILABLE`).
- The installed field does not change the sale quote; the asset is a machine in `state.machinery.machines` and is removed by ID.
- No auction was run at runtime.
