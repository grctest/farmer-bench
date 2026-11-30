# Gate 10 — Repeatable and economical — winter_wheat

Gate statement: a second cross-year wheat season terminates without harness faults, guards fail safely, and support cost is separate from viability.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | 730-day scripted runs seeds 1/2/3 `standard` (baseline artifact covers the boundary mechanics) |
| Registration/availability predicate | Horizon guard surfaces `OUTSIDE_HARVEST_WINDOW` + `requiredHarvestHorizonDays` instead of crashing on 365-day attempts |
| Handler | Dispatcher idempotency (`src/farmbench/runner/dispatcher.ts#invokeTool`); order-id-keyed completion |
| Engine mutation | Second cross-year cycle re-vernalizes from zero chill; no carry-over stand confusion |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` terminates at 730; scheduler drains queues |
| Persisted state | Terminal scores via `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Observation/alert | Guard reasons surface instead of exceptions |
| Recovery action | Repeat recovery pays again on its own side |
| Buyer/disposal gate | Second-cycle lots settle on the same ladder |
| Ledger/NAV settlement | Technical support passes on 730 days; economics do not verify from source (cross-year margin needs authoritative calibration) |

Verdict: Partial (technical support passes on 730-day runs; economics not verifiable)
Evidence class: source-verified + committed-artifact.
