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

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
