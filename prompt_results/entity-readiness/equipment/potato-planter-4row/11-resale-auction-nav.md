# Stage 11 — Resale, auction and NAV

**Verdict: functional in source.**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Condition resale | `resaleValueAtCondition` = `fullConditionValueCents × condition / 100`; `realisticResaleValueCents` then applies hours/age depreciation and the used-machine haircut (leased = 0) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents` | source-verified |
| Auction gross | `auctionRealisedGrossCents` starts from book × condition and the appraisal hours/age basis (`AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`) and adds seeded ±10% `AUCTION_MARKET_NOISE_PCT` on the `machinery.auction` stream | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | source-verified |
| Fees | `auctionSettlement` charges 3% commission + 15000 c transport; `AUCTION_RELIST_COST_CENTS = 7500` posted once as the failed-sale fee | `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Lease guard | `list_machine_auction` and `relist_machine_auction` refuse a leased machine; a leased planter is worth zero in NAV | `src/farmbench/tools/registry/machinery-auction.ts`, `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | source-verified |
| Private sale | `sell_machine` prices from the engine quote (caller price labels echoed in `ignoredArgs`), posts cash once, removes the machine, detaches it from other machines' bindings | `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | source-verified |
| Same condition truth | Direct sale, auction and relist all read the machine's persisted `condition`/`engineHours` | `src/farmbench/engine/machinery.ts` | source-verified |
| NAV | `scoreFarmRun` sums `machine.resaleValueCents`; a sold machine is removed from `state.machinery.machines`, so the asset and the proceeds are never both counted | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Trace

- **Auction lifecycle:** `list_machine_auction` (reserve compared against gross
  hammer) → `settle_machine_auction` (pays commission + transport on a sale, or
  records `not_sold` and posts the 7500 c fee once) → `relist_machine_auction`
  (no fee re-charge).
- **NAV settlement:** the ledger posts the cash proceeds; the machine record is
  removed; `scoreFarmRun` reads the remaining fleet, so no double-count.
- **Persisted state:** `machine.condition`, `engineHours`, `acquisitionYearIndex`,
  `acquisitionDay`, auction listing records.

## Notes

- The condition-only resale basis is intentional and loss-making on a worn unit;
  it is the documented single authority (`lat.md/crops.md`).
- The planter's used price `1365000` is a purchase price, not a residual; resale
  is derived from `fullConditionValueCents`, not the used price.