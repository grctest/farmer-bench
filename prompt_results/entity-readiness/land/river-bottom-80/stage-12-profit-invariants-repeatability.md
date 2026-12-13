# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day ownership of river bottom 80 be reconciled and repeated, with invariants holding?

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
| Purchase and closing math | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`; `buy_land` | source-verified | confirmed |
| Rent/revenue and sale quote | `#parcelSaleQuoteCents`, `#revaluedLandQuoteCents` | source-verified | confirmed |
| NAV includes owned parcel, excludes leased | `src/farmbench/engine/scoring.ts#landMarketValueCents` | source-verified | confirmed |
| Mortgage liability | `computeNav` term-loan line | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| Second-season persistence | state carries parcel/field/history/zones | source-verified | confirmed (not run) |

## Reconciliation sketch (source-derived)

- Buy: 41,600,000¢ + 832,000¢ = 42,432,000¢; NAV records the revalued market value (3%/yr bounded), mortgage reduces net worth.
- Rent alternative: ~17,805¢/ac engine reserve vs 28,000¢/ac published rent, so the rent actually paid depends on the winning bid.
- Sale: revalued quote − 2% closing, gain vs basis.
- Flood losses are weather-driven; the `flood_risk` feature adds no direct yield penalty (RB-03).

## Gaps

- No fixed-seed run; economics not established.
