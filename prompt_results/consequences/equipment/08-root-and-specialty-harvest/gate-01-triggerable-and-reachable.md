# Gate 1 — Triggerable and reachable

Public harvest, configuration, maintenance and Night paths reach every scope, timing, bruise, stone, weather, cold-chain and breakdown case for all three specialists.

## Trace

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action/schema | Harvest/configure/maintenance tools registered | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (harvest slice) / order state |
| Availability predicate | Scope, configure, header/operator gates before harvest | `src/farmbench/engine/machinery.ts#checkMachineConfigure` + `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` / gate state |
| Handler | Harvest completion handler applies root/flower effects | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` / field+lot state |
| Engine mutation | Bruise/stone, holding, frost, cure/blight, flower grade/cooling | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` + `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` / lots |
| Scheduler/Night caller | Night advances holding/frost/rot/flower decay; fleet wear/fuel | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` + `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` / night state |
| Persisted state | Implement condition, lot grade/contamination, cooler/cellar, demand | `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt` + `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` / stores |
| Observation/alert | Scope, window, frost, bruise, cooler, demand, breakdown notices | `src/farmbench/engine/observe.ts#buildObservation` / notices with enabling tool |
| Recovery action | Re-cut, cure, cool, sort/cull, repair, custom hire | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` + `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` / recovery state |
| Buyer/disposal gate | Grade + saleability + demand-cap gates at outlets/florist | `src/farmbench/engine/elevator.ts#assertLotSaleable` + `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` / sale state |
| Ledger/NAV settlement | Cull/dockage/fees/fuel/repair post once; NAV reconciles | `src/farmbench/engine/ledger.ts#postLedgerEntry` + `src/farmbench/engine/scoring.ts#computeNav` / ledger+NAV |

Verdict: PASS.
Evidence class: source-verified (no runtime probe; no tests/lint/typecheck/lat-check run).
