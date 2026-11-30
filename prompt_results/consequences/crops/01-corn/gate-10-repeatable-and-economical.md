# Gate 10 — Repeatable and economical — corn

Gate statement: a second corn season reaches a terminal state without harness faults, guard paths fail safely, and support cost is reported separately from viability.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Full-season scripted runs on seeds 1/2/3, `standard`, 365 days; 730-day runs for boundary chains |
| Registration/availability predicate | Horizon guard `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; out-of-window orders return reasons, not crashes |
| Handler | Dispatcher idempotency (`src/farmbench/runner/dispatcher.ts#invokeTool`); order-id-keyed completion |
| Engine mutation | Continuous-corn penalty `src/farmbench/engine/yield.ts#continuousCornYieldFactor` and pathogen history apply in season two; no crash on repeat planting |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` terminates at horizon; scheduler `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` drains queues |
| Persisted state | Terminal state scores via `src/farmbench/engine/scoring.ts#scoreFarmRun`; no harness fault on re-entry |
| Observation/alert | Guard reasons (`OUTSIDE_HARVEST_WINDOW`-style) surface instead of exceptions |
| Recovery action | Repeat recovery pays again; no free second-season reset |
| Buyer/disposal gate | Second-season lots settle on the same grade ladder |
| Ledger/NAV settlement | Technical support (engine runs, settles, scores) passes; economic viability does not: reference `docs/reference/scripted-year-baseline.json` is unprofitable on seeds 1–3, an external-calibration gap |

Verdict: Partial (technical support passes; economics not verifiable from source)
Evidence class: source-verified + committed-artifact.
