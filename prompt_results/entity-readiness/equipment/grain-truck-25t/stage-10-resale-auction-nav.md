# Stage 10 - Resale, auction and NAV value

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Primary sale quote from condition once, hours/age, 25% haircut | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#USED_MACHINE_SALE_HAIRCUT_PCT` | source-verified |
| Sale removes the asset and credits proceeds | `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; `src/farmbench/tools/registry/machinery.ts` (`sell_machine`) | source-verified |
| Auction 3% commission + 15,000 c transport | `src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| 4%/yr age depreciation to a 0.4 floor, +/-10% market noise | `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT`, `#auctionRealisedGrossCents` | source-verified |
| Relist fee 7,500 c and reserve gate | `#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`; `src/farmbench/tools/registry/machinery-auction.ts` (`relist_machine_auction`) | source-verified |
| Lien-release gate before sale/auction | `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/tools/registry/machinery-auction.ts` (`lienSaleGuard`, enabling `release_lien`) | source-verified |
| No buyer-supplied price; realised gross is engine-derived | `#auctionRealisedGrossCents` (all inputs engine/state) | source-verified |
| NAV/scoring once | `src/farmbench/engine/scoring.ts` machinery bucket; `#withRecomputedResale` single condition-write site | source-verified |

## Notes

- Auction gross = book x condition x hours factor x age factor x (1 + noise); the reserve check gates the hammer, so a failed reserve cannot settle.
- Leased machines are deliberately worth zero in `realisticResaleValueCents` (no equity), so a lease cannot mint NAV.
- No auction was run at runtime; the arithmetic and gates are source-verified.
