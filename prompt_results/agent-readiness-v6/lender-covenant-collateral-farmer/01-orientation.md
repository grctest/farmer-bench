# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_lender_status`, `get_credit_status`, `get_upcoming_obligations` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - NAV, covenant inputs/results, base, package, windows, rating from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Covenant inputs derive from state and NAV | `src/farmbench/engine/lender.ts#covenantInputsFromState` | SV |
| Covenant results are computed | `#covenantResults` | SV |
| Borrowing base derives from eligible collateral | `#borrowingBaseFromState`, `#eligibleCollateralCents` | SV |
| Package gaps are read | `#lenderPackageStatus` | SV |
| Review window is days 1-30 | `#REVIEW_WINDOW_OPEN_DAY`, `#REVIEW_WINDOW_CLOSE_DAY` | SV |
| What-if args isolated behind `whatIf` | `src/farmbench/tools/registry/finance.ts:1499-1560` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Mutation: none.
- Night: none for reads.
- Persisted state: applications, pledges, loans.
- Observation: lender/credit status.
- Ledger/NAV: reads both.
- Rejection: unknown ids.

## Notes

The what-if path is read-only and labelled; it cannot post.
