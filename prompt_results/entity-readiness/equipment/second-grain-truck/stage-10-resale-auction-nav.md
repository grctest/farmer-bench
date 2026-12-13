# Stage 10 - Resale, auction and NAV value

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Sale quote from condition once + hours/age + 25% haircut | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents` | source-verified |
| Sale removes only that machine | `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (filters by `machineId`); `src/farmbench/tools/registry/machinery.ts` (`sell_machine`) | source-verified |
| Auction settlement 3% + 15,000 c transport | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| Age depreciation to 0.4 floor, +/-10% noise | `#auctionRealisedGrossCents`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Relist 7,500 c, reserve gate | `#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`; `src/farmbench/tools/registry/machinery-auction.ts` (`relist_machine_auction`) | source-verified |
| Lien-release gate | `src/farmbench/engine/lender.ts#lienSaleGuard`; `machinery-auction.ts` (`release_lien`) | source-verified |
| No caller price | auction inputs are engine/state only | source-verified |
| NAV/scoring once, first truck undisturbed | `src/farmbench/engine/scoring.ts` machinery bucket; `#withRecomputedResale` | source-verified |

## Notes

- `sellMachine` filters the machine list by ID, so disposing the second truck leaves the first in `state.machinery.machines`. Leased units carry zero resale in `realisticResaleValueCents`.
- Auction gross is book x condition x hours x age x noise, gated by reserve; a low reserve can fail without settling.
- No auction was run at runtime.
