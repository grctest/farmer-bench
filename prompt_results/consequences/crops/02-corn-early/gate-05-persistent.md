# Gate 05 — Persistent — corn_early

Gate statement: hybrid stand failure, seedbank, pathogen pressure, lot condition, and debts survive the next tick, phase, and year boundary.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | 730-day runs; snapshot reload across day 365 |
| Registration/availability predicate | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` with `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed) |
| Engine mutation | Failed stands persist; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; N-pool debit; no silent re-alias to `corn` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` rollover; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Stand with `cropId=corn_early`, seedbank, pathogen history, lot grade/moisture (via inherited `corn` profile), debts |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` keeps hybrid identity on both sides |
| Recovery action | Next-season inputs pay again; ceiling and resistance unchanged |
| Buyer/disposal gate | Prior lots keep grade at `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Ledger/NAV survive replay (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`); unharvested stands mint nothing |

Verdict: Pass
Evidence class: source-verified (runtime not re-probed).
