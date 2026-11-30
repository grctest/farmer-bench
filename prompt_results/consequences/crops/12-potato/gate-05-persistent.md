# Gate 05 — Persistent (potato)

Gate statement: failed stands, rotation pressure, cure/cellar state, sample lots, plow obligation and receivables survive their boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Snapshots preserve fields, cellar, ledger | Persistence layer |
| Registration/availability predicate | Rollover keeps schemas | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | Invariants after replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Rotation pressure multi-year; cure outcome never heals | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#potatoCureOutcome` |
| Scheduler/Night caller | Holding clocks persist until resolved | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Persisted state | Sample grade and cellar condition persist | `src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier` |
| Observation/alert | Aged lots still report holding/cellar risk | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Recovery leaves residual storability loss | Cure/sort path |
| Buyer/disposal gate | Persisted grade drives all contract outlets | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | NAV includes legacy lots/receivables | `src/farmbench/engine/scoring.ts#computeNav` |
| Gap | Next-season plow obligation has no verified mandatory carrier | MISSING — potato plow-obligation state |

Verdict: Partially functional
Evidence class: source-verified
