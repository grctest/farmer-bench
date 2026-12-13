# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day ownership of irrigated 120 be reconciled and repeated with invariants holding?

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

- Buy: 81,600,000¢ + 1,632,000¢ closing.
- Rent: engine reserve ~24,371¢/ac at cycle 1 vs 28,000 published.
- Irrigation revenue requires the pivot machine plus a usable right; after `buy_land` the field lacks the feature, so the right may not be usable at completion (IR-01).
- Sale: revalued quote − closing.

## Gaps

- No fixed-seed run; economics not established.
