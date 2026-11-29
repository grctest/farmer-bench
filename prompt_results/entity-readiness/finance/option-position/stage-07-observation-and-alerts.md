# Stage 7 — Observation and alerts — option position

Verdict: **Functional**. `get_options` and the deadline wall disclose positions, terms and expiry enabling tools. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `get_options` exposes position terms | source-verified | options registry | present |
| option_expiry with enabling tool | source-verified | `namedDeadlines` | present |
| No hidden margin call | source-verified | Night notices | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_options` |
| Exact schema | read-only, phase '*' |
| Registration / availability | options domain |
| Handler | reduces positions to rows with mark/premium |
| Engine mutation | none |
| Scheduler/Night caller | observation refresh |
| Persisted state / invariants | positions |
| Observation / alert | expiry/margin disclosures |
| Ledger / NAV settlement | read-only |
| Exact source symbols | `get_options`, `namedDeadlines` |
| Evidence class | source-verified |

## Findings raised here
None.
