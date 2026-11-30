# Gate 04 — Propagating

Real paths reach the tractor, cellar and cooler, lots, fields, florist demand, workers, contractors, and shared capacity; implement fire/spill spread has no dedicated seam.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Shared machine/crew binding couples specialists to tractor and field ops | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Registration/availability predicate | Specialty-for-operation mapping binds qualified operators only | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` |
| Handler | Field-operation completion writes field, lot, cellar/cooler, and demand effects | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Engine mutation | Root cellar funding and occupancy couple lots to structure condition | `src/farmbench/engine/storage-logistics.ts#fundRootStore`, `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`, `src/farmbench/engine/storage-logistics.ts#rootStructureConditionFactor` |
| Scheduler/Night caller | Cooler structure build and capacity gate couple flowers to cold chain | `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` |
| Persisted state | Flower cutting state, cooler temp/RH, demand caps, and cellar condition persist | `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState`, `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches` |
| Observation/alert | Demand, cooler, and holding alerts surface outlet and storage coupling | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Custom hire and replacement reroute missed windows at cost | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Florist settlement and specialty bands read the same persisted truth | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand` |
| Ledger/NAV settlement | MISSING — implement fuel/fire and hydraulic spill to cooler/cellar, worker, and soil/water | MISSING — see F-08-01 |

Verdict: Partially functional

Evidence class: source-verified
