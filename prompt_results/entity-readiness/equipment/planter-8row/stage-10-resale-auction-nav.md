# Stage 10 - Resale, auction and NAV

**Verdict: Partially functional** (source-verified; Medium used-basis gap).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from condition and hours against the 1,000,000 c opening anchor | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`; `starting_fleet.resale_value_cents` | source-verified |
| Sale path | `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; `src/farmbench/tools/registry/machinery.ts` (`sell_machine`) | source-verified |
| Auction 3% + 15,000 c transport | `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| 4%/yr depreciation, 0.4 floor, +/-10% noise | `#auctionRealisedGrossCents`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Relist 7,500 c, reserve gate | `#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`; `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Lien-release gate | `src/farmbench/engine/lender.ts#lienSaleGuard`; `machinery-auction.ts` (`release_lien`) | source-verified |
| Lease return removes the asset | `sellMachine` filters by ID; leased resale is zero | source-verified |
| NAV/scoring once | `src/farmbench/engine/scoring.ts`; `#withRecomputedResale` | source-verified |

## Finding

- **PL-F03 (Medium)** - USED-BASIS: in `src/farmbench/tools/registry/machinery.ts` the used branch sets `fullConditionBasisCents = equipment.purchase_price_cents` (the NEW price), then mints resale at condition 58 / 2,000 h through `realisticResaleValueCents`. The asset's NAV basis therefore comes from the new price, not the 945,000 c used price paid. At 2,000 h the hours factor (1/(1+0.5)) and 25% haircut keep the minted resale below the used cost, so this is not a NAV mint, but the basis is not the acquisition cost.

## Notes

- The condition-65 opening unit prices from its 1,000,000 c anchor.
- No auction was run at runtime.
