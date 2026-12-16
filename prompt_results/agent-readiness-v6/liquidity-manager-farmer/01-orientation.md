# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_upcoming_obligations`, `get_nav_breakdown`, `get_financial_report`, `get_credit_status`, `get_lender_status`, `get_profit_levers` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - payable wall, NAV, rating, borrowing base, covenants read from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Payable wall aggregates the same items as the observation | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | SV |
| NAV breakdown reconciles to the total | `src/farmbench/engine/scoring.ts#reconcileNavBreakdown`, `#assertNavBreakdownReconciles` | SV |
| Credit rating derives from persisted applications | `src/farmbench/engine/credit.ts#creditRatingFromApplications` | SV |
| Lender covenant inputs derive from state | `src/farmbench/engine/lender.ts#covenantInputsFromState` | SV |
| Both NAV bases are labelled | `src/farmbench/engine/scoring.ts#NAV_BUCKET_BASES`, `#navBasisLabels` | SV |

## Trace

- Tools: read-only, phase `*`.
- Availability: none.
- Mutation: none.
- Night: none.
- Persisted state: finance, ledger, obligations, credit applications.
- Observation: cash flow and NAV slices.
- Ledger/NAV: none.
- Rejection: unknown ids.

## Notes

The orientation surface is broad enough to see cash, debt, rating, base and covenants before borrowing.
