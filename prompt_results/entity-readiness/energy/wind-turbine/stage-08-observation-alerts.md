# Stage 8 — Observation and alerts

## Claim under audit

Verify status readouts and alerts.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status` |
| Registration + availability predicate | diversification.ts:488; operations.ts:996 |
| Handler | diversification.ts:527-563; observe.ts#buildObservation; observe-views.ts:1889 |
| Engine mutation | Read-only |
| Scheduler / Night caller | Status includes energySiteStatus + lastSettledYearIndex |
| Persisted state + invariants | No mutation |
| Observation / alert | alerts name settlement/export tools |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | diversification.ts:527-563; observe-alerts.ts:739 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Condition/capacity/floor/export disclosed | diversification.ts:540-563 | source-verified | PASS |
| 2 | Enabling tools named | diversification.ts:538,562 | source-verified | PASS |
| 3 | Applied wind multiplier disclosed | diversification.ts:540-563 | source-verified | GAP — WI-02 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PARTIAL | WI-02 |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **WI-02 (Medium, open (partially resolved))** — Published wind regime multipliers reach settlement only indirectly

## Stage verdict

Stage 8 verdict: observation good except the applied wind multiplier.
