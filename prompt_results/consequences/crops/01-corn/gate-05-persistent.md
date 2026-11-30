# Gate 05 — Persistent — corn

Gate statement: material corn effects survive the next tick, phase, and crop-year boundary for their documented duration.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | 730-day runs (seed 1/2/3, `standard`); snapshot reload across day 365 |
| Registration/availability predicate | Harvest-horizon guard `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` with `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed, once-only) |
| Engine mutation | Failed stands persist (no silent replant); `src/farmbench/engine/soil.ts#advanceWeedSeedbank` seedbank carry-over; N-pool debit persists via `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` year rollover; scheduler `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` keeps work-order truth |
| Persisted state | Stand, compaction, `weedSeedbank`, pathogen history, lot moisture/grade, receivables/liabilities |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` reports the same ids on both sides of the boundary |
| Recovery action | Next-season replant/weed control pays again; no free reset of seedbank or pathogen pressure |
| Buyer/disposal gate | Prior-year lots keep grade at `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; no year-rollover upgrade |
| Ledger/NAV settlement | Ledger/NAV survive replay and snapshot reload (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`); unharvested stands mint no phantom lot or cash |

Verdict: Pass
Evidence class: source-verified (boundary arithmetic source-derived; runtime not re-probed).
