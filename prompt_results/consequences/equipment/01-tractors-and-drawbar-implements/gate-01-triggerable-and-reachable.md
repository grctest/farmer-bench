# Gate 1 — Triggerable and reachable (tractors/tillage)

A public tool, work order or Night path reaches every omission, delay, overload, contamination, weather exposure and failure for all six assets; configuration-only helpers were not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `till` / `transport_machine` work orders; `calibrate_equipment` (kinds `tyres`, `cultivator_depth`); `schedule_maintenance`, `repair_machine`, `manage_shop`, `lay_up_machine` / `draw_machine_from_layup` | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | `EQUIPMENT_OPERATIONS` gates catalog capabilities; `checkMachineConfigure` refuses underpowered/incapable binding with `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Handler | `configureMachineToolEntry` writes attachment/option/weight stamps; scheduler binds power unit + implement per order | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Engine mutation | `machinePhysicsForOrder`, `applyFieldOperationCompletion`, `createMachinerySystem` tick (wear, fuel, cold, breakdown) | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Scheduler/Night caller | `createSchedulerSystem` advances orders; `autoResumeDecision` governs paused-order resume; Night applies cold exposure | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | `MachineState` (condition, engine hours, odometer, fuel, calibration ordinals, `winterDiesel`, `laidUp`, `outOfService`); field compaction/residue/seedbed | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor` |
| Observation/alert | Service/calibration/grounded/breakdown alerts with enabling tools | `src/farmbench/engine/observe-alerts.ts` (service/grounded), `src/farmbench/engine/machinery-system.ts` (reserve/cold) |
| Recovery action | Service, calibration, repair with stocked parts, winterize/lay-up, replacement purchase | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` |
| Buyer/disposal gate | `machineSaleQuoteCents` -> `auctionSettlement` -> sell/auction; qualification gates (`operatorQualifiedForOperation`) | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Ledger/NAV settlement | Fuel/repair post via `postLedgerEntry`; NAV via `computeNav` / `forcedLiquidationNav` | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Fire, spill and fuel-contamination triggers have no reachable damage path (gaps F-T1..F-T3);
every other failure class in the mandatory matrix is reachable.

Verdict: **Fully functional**

Evidence class: source-verified (catalog rows: committed-artifact)
