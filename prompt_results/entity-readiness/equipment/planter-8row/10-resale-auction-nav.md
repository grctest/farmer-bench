# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional** (source-verified; not re-probed).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| resale prices from condition against 1,000,000¢ anchor | `machinery.ts#resaleValueAtCondition`; scenario `fullConditionValueCents = round(1e6*100/65)=1,538,462` | source-verified | Pass |
| condition-65 anchor value = 1,000,000 | scenario invariant | source-verified | Pass |
| auction gross = condition + hours/age + noise | `machinery.ts#auctionRealisedGrossCents` | source-verified | Pass |
| 3% commission + 15,000¢ transport | `AUCTION_COMMISSION_RATE`, `AUCTION_TRANSPORT_CENTS`, `auctionSettlement` | source-verified | Pass |
| 4%/yr depreciation with 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` | source-verified | Pass |
| ±10% noise | `AUCTION_MARKET_NOISE_PCT = 0.1` | source-verified | Pass |
| 7,500¢ relist on failed sale | `AUCTION_RELIST_COST_CENTS`; `settle_machine_auction` (fee-once key) | source-verified | Pass |
| reserve gate | `auctionMeetsReserve`; `NEEDS_RELIST` | source-verified | Pass |
| failed sale does not settle | `settle_machine_auction` sets `not_sold`, returns before sale ledger | source-verified | Pass |
| NAV counts the machine | `scoring.ts#collectRawSums` (sums `machine.resaleValueCents`) | source-verified | Pass |
| lease return removes it | `machinery-system.ts#repossessExpiredLeases`; leased `resaleValueCents` = 0 | source-verified | Pass |
| no double sale across tick/year | listing status sold; `sell_machine` removes asset; order/auction once keys | source-verified | Pass |
| receivable in NAV | scoring reads receivables (see finance section; not planter-specific) | source-verified | (out of entity scope) |

## Complete trace

- **Public tool / schema:** `list_machine_auction`, `settle_machine_auction`,
  `relist_machine_auction`, `sell_machine`, `get_machinery_status`.
- **Registration / availability:** `machinery-auction.ts` entries in the
  registry; machinery domain; phase `M/A/E`.
- **Handler:** `list_machine_auction` creates a listing with a reserve (from
  state/dealer quote); `settle_machine_auction` re-checks the machine is not
  bound or leased/liens, computes `machineryAuctionQuoteFor` (capped at NAV
  mark), `auctionMeetsReserve`; on failure posts 7,500¢ once and stamps
  `not_sold` + `relistCostCents` → `NEEDS_RELIST` with enabling
  `relist_machine_auction`; on success posts commission/transport net proceeds
  and removes the machine.
- **Engine mutation:** `sell_machine` (`equipment-acquisition.ts`) removes the
  machine, clears attachment/header bindings on survivors (`detachSoldMachine`),
  releases sprayer hygiene, credits proceeds once; `repossessExpiredLeases`
  deletes expired leases.
- **Scheduler / Night:** lease repossession and lease payments run in the Night
  machinery system; auction listings are state, settled by tool.
- **Persisted state:** `machineAuctions[]` (`status`, `reservePriceCents`,
  `realisedPriceCents`, `relistCostCents`); `machinery.machines[]` removal;
  `ledger` (sale proceeds, commission, transport, relist); `resaleValueCents`.
- **Observation / alert:** `get_machinery_status` `resaleValueCents`,
  `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`,
  `conditionAtResaleCents`, `estimatedAgeYears`. Notices `NEEDS_RELIST`,
  `MACHINE_AUCTION_UNSOLD`, `LEASE_EXPIRED`.
- **Ledger / NAV:** auction settlement uses `auctionSettlement(gross)` net of
  commission + transport; NAV uses `machine.resaleValueCents` (appraisal with
  hours/age + used-sale haircut) — same basis as the auction valuation.
- **Invariants:** machine removed on sale; no negative condition/price; ledger
  once keys guard repeats.

## Findings touching this stage

None open. (Prior-artifact note: the fleet anchor check is an assertion in
`scenario.ts`; the NAV mark may sit below the 1,000,000¢ anchor after the
appraisal haircut, which is intended and permitted by the invariant.)
