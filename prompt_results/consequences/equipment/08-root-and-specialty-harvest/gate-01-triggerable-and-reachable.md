# Gate 01 — Triggerable and reachable

Public harvest, configuration, maintenance, and Night paths reach every scope, timing, bruise, stone, weather, cold-chain, and breakdown case for all three specialist assets.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest and cut-flower verbs with crop-scope checks; configure/calibrate verbs | `src/farmbench/tools/registry-work-order-harvest.ts#forageToolEntries` |
| Registration/availability predicate | Header compatibility and specialty-operator qualification refuse bad binds | `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Handler | Harvest completion settles lots, moisture, grade, and blight timing | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Scope, bruise, frost, cure, blight, flower-grade, and cold-chain math applied | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct`, `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` |
| Scheduler/Night caller | Night advances holding loss, frost exposure, flower decay, and wear | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| Persisted state | Implement condition/hours, field stones/moisture, lot/cooler/cellar state | `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` |
| Observation/alert | Scope, holding-window, frost, bruise, cooler, demand, and breakdown alerts | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Re-cut, re-lift, cure, cool, sort/cull, repair, custom hire, replacement | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Saleable assertion and grade caps at root, flower, and florist outlets | `src/farmbench/engine/elevator.ts#assertLotSaleable`, `src/farmbench/engine/crop-quality.ts#specialtyCropBand` |
| Ledger/NAV settlement | Ledger post; NAV and scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional

Evidence class: source-verified
