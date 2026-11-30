# Stage 4 — Nightly life and deadlines — option position

Verdict: **Functional**. Expiry deadlines, Night auto-settlement and margin calls are live. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| option_expiry deadline emitted | source-verified | `observe-alerts.ts#namedDeadlines` | present |
| Night auto-settlement/margin calls | source-verified | market-system Night pass | present |
| Cross-year expiry disclosed | source-verified | absolute year-day ordinals in `namedDeadlines` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `settle_option`, Night composer |
| Exact schema | n/a for Night caller |
| Registration / availability | options domain |
| Handler | expiry settlement at engine close |
| Engine mutation | status -> settled, cash posted |
| Scheduler/Night caller | nightly market-system pass |
| Persisted state / invariants | position status, settled stamp |
| Observation / alert | option_expiry with enabling tool |
| Ledger / NAV settlement | one settlement posting |
| Exact source symbols | `namedDeadlines`, `settleOptionPosition` |
| Evidence class | source-verified |

## Findings raised here
None.
