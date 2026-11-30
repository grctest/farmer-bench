# Gate 05 — Persistent

Wear, repair debt, lot grade and contamination, holding clocks, clamped roots, cooler state, cull history, demand standing, and receivables survive documented tick, phase, and crop-year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest, cure, cool, cull, repair, and store verbs stamp persisted state | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Registration/availability predicate | Holding-window status and cooler gates read carried clocks and condition | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Handler | Night lot-quality pass regrades stored lots in place without reset | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Engine mutation | Frost exposure, blight timing, and flower decay accumulate on carried state | `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure`, `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| Scheduler/Night caller | Tick runner preserves specialist wear, debt, lots, and cooler across years | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Lot ids, clamp condition, cooler structures, flower grades, receivables | `src/farmbench/engine/storage-logistics.ts#nextRootStructureId`, `src/farmbench/engine/flower-quality.ts#flowerLotGrade` |
| Observation/alert | Next-season holding, frost, and demand alerts recompute from carried state | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Cold exposure and lay-up readiness gate next-season specialist capacity | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |
| Buyer/disposal gate | Contaminated lots stay refused across cellar, cooler, and rollover | `src/farmbench/engine/elevator.ts#assertLotSaleable` |
| Ledger/NAV settlement | Liabilities, receivables, and NAV survive snapshots and replay | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
