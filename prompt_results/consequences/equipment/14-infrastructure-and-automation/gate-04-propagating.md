# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | All Gate 1 mutations; the propagation is read through Night plus `get_infrastructure_status`, `get_drainage_status`, `get_power_status`, `get_automation_status`, `get_action_capacity`, field/herd observations. |
| Registration/availability predicate | Dependent callers gate on persisted state, not caller flags: scheduler reads `infrastructureBlocksField`; agronomy reads `field.drainage`; automation reads `powerAvailable`. |
| Handler | `scheduler/index.ts#createSchedulerSystem`; `agronomy.ts`; `automation.ts#runNightAutomations`; `labor-system.ts#runNightDomainPasses`; `housing.ts#validatePastureAssignment`; `water-operations.ts#waterSystemStatus`. |
| Engine mutation | `applyInfrastructureServiceDerates` persists `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor`; `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` reads the asset factor into drainage depth; `infrastructureBlocksField` pauses orders; `powerAvailable`/`pausedAutomationAssetsForState` pause automation; `waterSystemStatus` zeroes stock water on a failed pump; `failedStorageSpoilageFactor` raises storage shrink; `barnCapacityLossHead` removes housing head; `theftExposureFactor` lifts realized theft. |
| Scheduler/Night caller | Scheduler Night and dispatch; agronomy tick (tile drainage through `updateSoilWithFlux`); livestock Night (`advanceHerdForTick`, `advancePredationNight`); finance Night (`theftNight`); automation Night. |
| Persisted state | Field drainage/service factors, work-order paused status and `pausedReason`, herd health/reserves, power pause list, inventory losses, housing head. |
| Observation/alert | Paused work-order alerts naming `repair_infrastructure_asset`; `INFRASTRUCTURE_FAILED_<KIND>`; `PUMP_DEPENDENT_ORDER_BLOCKED`; `POWER_UNAVAILABLE`; `PREDATION_EVENT`; `STORAGE_*` and `BALE_*` notices. |
| Recovery action | Repair/construct, outlet clearing, pump repair, generator service/refuel, predator control/guardian, service automation. |
| Buyer/disposal gate | Dependent lots keep their own quality/safety gates; lien guard on structure/energy sales. |
| Ledger/NAV settlement | Indirect: yield loss, storage spoilage, theft, livestock death write-offs; direct repair postings. |
| Exact source symbol | `scheduler/index.ts` lines 964-1001, 1246-1252, 1812, 1890; `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`; `power-system.ts#powerAvailable`; `water-operations.ts#waterSystemStatus`; `farm-security.ts#theftExposureFactor`; `housing.ts#validatePastureAssignment`. |
| Evidence class | source-verified |

## Reach by target

- **Fields / crops:** failed drainage assets block work orders and reduce tile drainage, which feeds soil waterlogging and yield; failed well/pump blocks irrigation orders.
- **Livestock:** failed pump zeroes stock water (`waterSystemStatus`); failed storage raises spoilage; a failed opening barn removes `FAILED_BARN_CAPACITY_LOSS_HEAD` head at move time. Fence/gate failure does **not** feed `predationRisk` or an escape incident (F-14-07).
- **Water:** outlet blocking lowers drainage; failed drainage writes persisted runoff stamps (`stampDrainageRunoff`), which raise later flood exposure (`floodRunoffExposureBonusPct`).
- **Power loads / automation rules:** outage or a failed/undersized generator pauses serviced automation (`pausedAutomationAssetsForState`), and rules record `power_unavailable`.
- **Shared capacity:** installed automation changes the overhead reserve through `automationLabourHoursForState` -> `overheadReserveHours`; predator/water/drainage passes all run in the shared Night chain.
- **Neighbours / water bodies / shared crew:** deliberately **not** propagated. `infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` is `'farm_only'` and `offFarmSpreadPolicy()` lists `neighbours`, `water_bodies`, `shared_crew` as scoped out. This is a documented scope bound, not a hidden omission; neighbour standing still moves through spray-drift, manure and setback violations on their own paths.

## Verdict

**PARTIAL.** Propagation is real for fields, crops, livestock water, storage, power loads, automation rules and shared capacity (source-verified); it is absent for failed-enclosure predation/escape (F-14-07) and intentionally farm-bounded for off-farm carriers (documented scope).
