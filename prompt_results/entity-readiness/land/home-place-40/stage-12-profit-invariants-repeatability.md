# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day year on the home place be reconciled (rent or purchase, closing, tile, rent/revenue, sale or renewal), repeated for a second season, and does `assertStateInvariants` hold?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | source-only |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Rent obligation posts in two installments | `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS`; Night rent settlement | source-verified | confirmed |
| Contracted rent is a NAV liability while leased | `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | source-verified | confirmed |
| Owned parcel is a NAV asset | `#landMarketValueCents` | source-verified | confirmed |
| Mortgage is a NAV liability | `computeNav` term-loan line | source-verified | confirmed |
| Invariants hub | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| Detailed NAV | `scoring.ts#computeDetailedNav` | source-verified | confirmed |
| Starting lease persisted across years | `leases.agreements` with notice/renewal day | source-verified | confirmed |

## Reconciliation sketch (source-derived)

- Leased year: cost 900,000¢ rent; revenue is whatever the 40 ac produce, plus the home-yard well/utilities value.
- Buyout: 7,200,000¢ + 144,000¢ closing = 7,344,000¢; then 40 × 22,500 = 900,000¢/yr rent stops and NAV gains the market value (revalued).
- The buyout quote (180,000¢/ac) is 12.5% of the rent basis - far above the 3.2% cap-rate used by the auction engine (which would imply ~703,000¢/ac at 22,500 rent) - so whether buying is ever rational depends on the agent's capital and the NAV mark, not on a sound price basis (HP-01).

## Gaps

- No fixed-seed run was performed; persistence of soil/history/zone/tenure across a second season is source-verified but not runtime-verified.
