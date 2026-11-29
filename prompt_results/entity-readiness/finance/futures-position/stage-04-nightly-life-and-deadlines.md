# Stage 4 — Nightly life and deadlines — futures position

Verdict: **Partial**. Night marking and margin enforcement are live with a standing-widened floor, but the public readout publishes only the base rate. Cross-year expiry disclosure is now fixed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Night uses standing-widened maintenance floor | source-verified | `market-system.ts#futuresMaintenanceFloorCents:968-977` | present |
| Readout publishes base-rate floor | source-verified | `tools/registry/quotes.ts:645` | reproduces FUT-01 |
| Cross-year expiry in deadline wall | source-verified | `observe-alerts.ts#namedDeadlines` | **FUT-02 NOW-FIXED** |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_futures_positions`, Night composer |
| Exact schema | read-only |
| Registration / availability | markets domain |
| Handler | Night computes floor with `standingFactor = 1+(50-score)/500` |
| Engine mutation | liquidation when equity < floor |
| Scheduler/Night caller | `enforceFuturesMaintenance` at `market-system.ts:1001` |
| Persisted state / invariants | positions, notices |
| Observation / alert | futures_expiry deadline with `enablingTool:'close_position'` |
| Ledger / NAV settlement | margin call / liquidation posting |
| Exact source symbols | `futuresMaintenanceFloorCents`, `enforceFuturesMaintenance` |
| Evidence class | source-verified |

## Findings raised here
FUT-01 (Medium, source-verified, open); FUT-02 resolved (deadline wall moved to `observe-alerts.ts#namedDeadlines`, which pushes all positions with absolute year-day ordinals and an enabling tool).
