# Gate 10 — Repeatable and economical — soybean

Gate statement: a second soybean season (including rotation into corn) terminates without harness faults, guards fail safely, and support cost is separate from viability.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Two-season runs seeds 1/2/3 `standard`; rotation successor plantings |
| Registration/availability predicate | Horizon guard `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; guards return reasons, not crashes |
| Handler | Dispatcher idempotency (`src/farmbench/runner/dispatcher.ts#invokeTool`) |
| Engine mutation | Successor receives the 40 lb/ac credit and +2% quality only via live callers; consecutive soybeans raise `rotationPathogenPressure` without inflating credit |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` terminates; scheduler drains queues |
| Persisted state | Terminal scores via `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Observation/alert | Guard reasons surface instead of exceptions |
| Recovery action | Repeat recovery pays again |
| Buyer/disposal gate | Second-season lots settle on the same ladder |
| Ledger/NAV settlement | Technical support passes; economics do not verify: dual harvest-plus-rotation role profitability needs authoritative calibration (reference unprofitable) |

Verdict: Partial (technical support passes; economics not verifiable)
Evidence class: source-verified + committed-artifact.
