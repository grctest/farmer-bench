# Gate 1 — Triggerable and reachable (loaders/attachments)

Every misuse, overload, fuel, structural, safety and defect case for all four loader ids is reachable through a public construct/configure/maintenance/Night path; helper-only paths were not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `configure_machine` (machineId, attachmentId); `start_work_order` with `construct` operation + assetId/structureId; `schedule_maintenance`, `repair_machine`, `manage_shop`, `lay_up_machine` / `draw_machine_from_layup`; `register_infrastructure_asset`, `inspect_infrastructure_asset`, `get_infrastructure_status`, `get_drainage_status`, `repair_tile` | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Registration/availability predicate | `EQUIPMENT_OPERATIONS` includes `construct`; `checkMachineConfigure` refuses underpowered/incapable binding with `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Handler | `configureMachineToolEntry` writes attachment stamps and validates against catalog mount/capability/power | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Engine mutation | `createMachinerySystem` tick (wear, fuel, cold, breakdown); construct completion writers | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` |
| Scheduler/Night caller | `WORK_ORDER_OPERATIONS` includes `construct`; `advanceWorkOrder` / `completeWorkOrder`; `advanceInfrastructureNight` | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#advanceWorkOrder`, `#completeWorkOrder`, `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` |
| Persisted state | `MachineState` (condition, hours, fuel, configure stamps, `outOfService`); infrastructure asset condition/failure flags | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` |
| Observation/alert | Configure refusal codes; service/grounded/breakdown alerts | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Reconfigure, refuel/service, repair, construct rework, inspect/repair asset | `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal gate | `machineSaleQuoteCents` -> `auctionSettlement`; N/A for triggers | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Ledger/NAV settlement | Fuel/repair post via ledger; NAV via scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — intra-group wrong-attachment refusal (bucket/blade/forks all carry `construct`, so the capability check passes any of them for a `construct` order); MISSING — overload-magnitude trigger; MISSING — loader fire trigger caller; MISSING — fuel/hydraulic spill trigger caller. Recorded as F-L1..F-L4.

Verdict: **Partially functional**

Evidence class: source-verified (catalog rows: committed-artifact)
