# Gate 02 — Immediate and stateful

The first effect changes persisted implement, order, field, lot, cooler, safety, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Specialist harvest binds implement, field, crop scope, and depth at creation | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Registration/availability predicate | Combine/mower fallback and out-of-scope crop refused with reason | `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop` |
| Handler | Completion writes lot quantity, grade, moisture, and blight/cure state | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Bruise dockage, stone risk, frost loss, and flower grade applied at once | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure`, `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality` |
| Scheduler/Night caller | Cooler capacity gate and demand cap bind immediately at intake | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches` |
| Persisted state | Lot grade/contamination, holding clocks, cooler temp/RH, cellar occupancy | `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`, `src/farmbench/engine/flower-quality.ts#NO_COOLER_TEMPERATURE_C` |
| Observation/alert | Holding-window and cooler alerts reflect the new persisted state | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Cure forecast, cooling, and sort/cull rewrite grade and quantity | `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast`, `src/farmbench/engine/flower-quality.ts#flowerLotGrade` |
| Buyer/disposal gate | Saleable gate reads the same persisted quality/safety truth | `src/farmbench/engine/elevator.ts#assertLotSaleable` |
| Ledger/NAV settlement | Fuel, labour, parts, and fees post to ledger and cash | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional

Evidence class: source-verified
