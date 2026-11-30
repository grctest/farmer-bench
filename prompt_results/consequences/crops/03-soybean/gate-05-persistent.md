# Gate 05 — Persistent — soybean

Gate statement: seedbank, pathogen pressure, the N credit, lot condition, and debts survive the tick, phase, and year boundary; unharvested stands mint nothing.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | 730-day rotation runs; snapshot reload across day 365 |
| Registration/availability predicate | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` with `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed) |
| Engine mutation | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; N-credit bank (40 × 1.12085 kg/ha, soybean-only-previous guard); rotation-quality history |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` rollover; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Seedbank, pathogen pressure, N-credit/rotation state, lot moisture/grade, ledger |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` unchanged across the boundary |
| Recovery action | Next-season inputs pay again; credit applies only through live callers |
| Buyer/disposal gate | Prior lots keep grade; no rollover upgrade at `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Ledger/NAV replay-identical (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`); unharvested stand yields no phantom inventory or credit |

Verdict: Pass
Evidence class: source-verified (runtime not re-probed).
