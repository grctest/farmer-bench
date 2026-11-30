# Gate 10 — Repeatable and economical — corn_early

Gate statement: a second hybrid season terminates without harness faults, guard paths fail safely, and support cost is separate from viability.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Full-season runs seeds 1/2/3 `standard`; 730-day runs for boundary chains; `realism_v1` frost-pocket comparison vs `corn` |
| Registration/availability predicate | Horizon guard `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; out-of-window orders return reasons |
| Handler | Dispatcher idempotency (`src/farmbench/runner/dispatcher.ts#invokeTool`) |
| Engine mutation | Second-season penalty via `src/farmbench/engine/yield.ts#continuousCornYieldFactor`; ceiling 195 bu/ac and 0.55 resistance persist |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` terminates; scheduler drains queues |
| Persisted state | Terminal scores via `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Observation/alert | Guard reasons surface instead of exceptions |
| Recovery action | Repeat recovery pays again |
| Buyer/disposal gate | Second-season lots settle on the same ladder and ceiling |
| Ledger/NAV settlement | Technical support passes; economics do not verify from source: escape value needs a fixed-seed frost counterfactual and authoritative calibration |

Verdict: Partial (technical support passes; economics not verifiable)
Evidence class: source-verified + committed-artifact.
