# Gate 1 — Triggerable and reachable (planters/seeding)

A public planting, configuration, maintenance or Night path reaches every omission, delay, wrong setup, contamination attempt and failure for all three planters.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant` work orders; `configure_machine` (attachment/options/weight/downforce); `calibrate_equipment` (kind `planter`); `schedule_maintenance`, `repair_machine`, `manage_shop`, lay-up/draw tools | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Registration/availability predicate | `EQUIPMENT_OPERATIONS` gates `plant`; `checkMachineConfigure` refuses underpowered/wrong plate/attachment (incl. potato scope) with `IMPLEMENT_INCOMPATIBLE`; `resolveFactoryOptions` / `factoryOptionCapabilityMismatch` price option drift | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#resolveFactoryOptions`, `#factoryOptionCapabilityMismatch` |
| Handler | Planting settlement via `applyCropWorkOrderCompletion`; physics via `machinePhysicsForOrder`; windows via `plantingWindowsForCrop` / `plantingWindowDeadlines` | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` |
| Engine mutation | Calibration debit -> `planterSeedErrorPct` -> `unevenEmergencePenaltyPct`; frost/crust/replant gates; compaction via `compactionUplift` | `src/farmbench/engine/calibration.ts#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Scheduler/Night caller | `createSchedulerSystem` advances plant orders; `autoResumeDecision` resumes after breakdown repair; Night applies cold/crusting exposure | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Planter condition/hours/calibration ordinals; seed inventory; field soil/temp/moisture; stand counts; work-order state | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Observation/alert | Planting deadlines, frost/input/stand/calibration/service/breakdown alerts with enabling tools | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`, `#outsideCatalogWindowWarning` |
| Recovery action | Recalibration, cleaning-adjacent service, repair with parts, reseed/replant, custom planting, replacement | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | `machineSaleQuoteCents` -> `auctionSettlement`; crop lot grade/price gates | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Ledger/NAV settlement | Seed, fuel, repair, labour post via `postLedgerEntry`; NAV via `computeNav` / `forcedLiquidationNav` | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Contamination, fire and spill triggers have no reachable damage path (gaps F-P1..F-P3);
every other failure class in the mandatory matrix is reachable, including the potato
planter's crop-scope binding.

Verdict: **Fully functional**

Evidence class: source-verified (catalog rows: committed-artifact)
