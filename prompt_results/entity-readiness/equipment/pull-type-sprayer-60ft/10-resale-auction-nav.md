# 10 — Resale, auction and NAV

## Verdict

**Partially functional (source-verified).** Resale pricing, commission (3%),
transport (15,000¢), failed-sale fee (7,500¢), NAV inclusion, lease-return
removal and single-settlement guards are live. The prompt's stated auction
depreciation curve no longer matches the live valuation: the hammer uses
`appraisalResaleCents` and is capped at NAV + 10% (PTS-60-10); the opening
sprayer NAV is 600,000¢ vs the 800,000¢ anchor (PTS-60-13).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Resale at condition | `machinery.ts#resaleValueAtCondition` | full-condition basis × condition/100 | source-verified |
| Full-condition basis | `#fullConditionValueCents` | stamped at creation/scenario/wear/repair | source-verified |
| Realistic NAV basis | `#realisticResaleValueCents` / `transaction-friction.ts#appraisalResaleCents` | hours/5000 (cap 0.6), age 5%/yr (cap 0.4), 25% haircut | source-verified |
| Auction hammer | `#auctionRealisedGrossCents` | `appraisalResaleCents` × seeded `machinery.auction` noise ±10% | source-verified |
| Auction quote cap | `machinery-auction.ts#machineryAuctionQuoteFor` | hammer clamped to `navMarkCents × 1.10` | source-verified (PTS-60-10) |
| Commission 3% | `AUCTION_COMMISSION_RATE`, `auctionSettlement` | live | source-verified |
| Transport 15,000 | `AUCTION_TRANSPORT_CENTS`, `auctionSettlement` | live | source-verified |
| Relist / failed-sale fee 7,500 | `AUCTION_RELIST_COST_CENTS`, `settle_machine_auction` | posted once per listing via `feeOnceKey`; relisting does not re-charge | source-verified |
| Reserve failure | `auctionMeetsReserve`; listing → `not_sold`, `NEEDS_RELIST` | live, non-destructive | source-verified |
| NAV includes the implement | `scoring.ts` `machinery` = sum of `resaleValueCents` | live | source-verified |
| Receivable in NAV | `scoring.ts` `receivables` bucket | live | source-verified |
| Lease return removes it | `machinery-system.ts#repossessExpiredLeases`; leased machines `resaleValueCents = 0` | live | source-verified |
| Sale posts once | `settle_machine_auction` sets listing status, removes machine; second settle → `AUCTION_CLOSED` | live | source-verified |
| Sale cannot double across tick/year | listing status/`closeMachineAuctionListings` on missing machine | live | source-verified |
| Prompt's 4%/yr floor 0.4 constants | `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` | exported but no live caller | source-verified (PTS-60-10) |

## Trace

- NAV: `scoreFarmRun` → `navBreakdown` → `machinery = Σ machine.resaleValueCents`.
  `withRecomputedResale` keeps the persisted mark in sync on wear, repair and
  fire.
- Auction: `list_machine_auction` → `machineryAuctionQuoteFor` (book =
  full-condition basis; cap by NAV + 10%) → `auctionRealisedGrossCents` →
  `auctionSettlement` (gross − 3% − 15,000) → `settle_machine_auction` → remove
  from fleet and `closeMachineAuctionListings`, posting commission/transport.
- Failed reserve: posts `contractor_expense`/`cash` of
  `AUCTION_RELIST_COST_CENTS` once (`auction-failed-fee:<listingId>`), stamps
  `not_sold`, `relist_machine_auction` reopens free.

## Findings

- **PTS-60-10 (Low)** — The two age-depreciation constants are dead; the live
  curve is `appraisalResaleCents`, and the ±10% noise is one-sided (capped at
  NAV + 10%).
- **PTS-60-13 (Low)** — Opening NAV vs anchor mismatch.

## Regression scenarios

- Positive: sell a condition-60 sprayer with no hours → `resaleValueAtCondition`
  = 800,000 × 0.75 (haircut) = 600,000; auction gross ≤ 660,000, net = gross −
  3% − 15,000.
- Negative: reserve above the hammer → `not_sold`, one 7,500¢ fee, machine
  retained; relist free; second settle → `NEEDS_RELIST`.

