# Stage 10 - Resale, auction and NAV

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from real condition and hours | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents` | source-verified |
| Sale path | `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; `src/farmbench/tools/registry/machinery.ts` (`sell_machine`) | source-verified |
| Auction 3% + 15,000 c transport | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| 4%/yr depreciation, 0.4 floor, +/-10% noise | `#auctionRealisedGrossCents`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Relist 7,500 c, reserve gate | `#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`; `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Lien-release gate | `src/farmbench/engine/lender.ts#lienSaleGuard`; `machinery-auction.ts` (`release_lien`) | source-verified |
| Lease return removes the asset | `sellMachine` filters by ID; leased resale is zero | source-verified |
| NAV/scoring includes the asset | `src/farmbench/engine/scoring.ts`; `#withRecomputedResale` | source-verified |
| No double post across tick/year | sale removes the machine; a retry returns `UNKNOWN_MACHINE`; auction ids are per listing | source-verified |

## Notes

- No buyer can supply a price: auction gross is engine-derived.
- No auction was run at runtime.
