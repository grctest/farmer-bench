# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day ownership of the hill quarter be reconciled and repeated with invariants holding?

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
| Purchase/closing math | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`; `buy_land` | source-verified | confirmed |
| Sale quote | `#parcelSaleQuoteCents`, `#revaluedLandQuoteCents` | source-verified | confirmed |
| NAV | `src/farmbench/engine/scoring.ts#landMarketValueCents` | source-verified | confirmed |
| Mortgage liability | `computeNav` term-loan line | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| Second-season state | parcel/field/history/zones carried | source-verified | confirmed (not run) |

## Reconciliation sketch (source-derived)

- Buy: 54,400,000¢ + 1,088,000¢ closing.
- Rent: engine reserve ~8,922¢/ac (cycle 1) vs published 28,000¢/ac.
- Sale: revalued quote − closing.
- C ground earns the lowest rent multiplier (0.82) and a lower yield multiplier, so the acquisition is cheap only because the market (neighbours) also bids less.

## Gaps

- No fixed-seed run; economics not established.
