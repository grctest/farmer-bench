# Gate 1 — Triggerable and reachable

**Verdict: Partially functional.** Every omission/delay/overload/failure in the
failure matrix reaches a real public tool or Night path except **machine fuel
contamination**, whose writer (`stampMachineFuelQuality`) has no production
caller.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`), `refuel`, `calibrate_equipment`, `clean_implement`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`, `buy_machine`, `lease_machine`, `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `hire_contractor`, `manage_shop`, plus work-order create/advance/dispatch (`start_work_order`, `advance_work_order`) and the Night system. |
| Registration / availability predicate | All entries registered in `machineryToolEntries`, `machineryLogisticsToolEntries`, `repairToolEntries`, `configureMachineToolEntry`; `refuel` refuses implements without a tank; `calibrate_equipment` refuses laid-up or freezing day; `schedule_maintenance` requires `machineServiceOverdue`/odometer (else `SERVICE_NOT_DUE`); `clean_implement` only `tillage`/`planter`. |
| Handler | Tools mutate `FarmState` (machine record + ledger) directly; Night callers in `createMachinerySystem`, `createSchedulerSystem`, `advanceIncidentsNight` and `runShopNight` process wear, breakdown, fire, spill, maintenance and repair completion. |
| Engine mutation | `applyMachineWear`, `rollBreakdown`, `applyMachineFireDamage`, `recordMachineSpill`, `breakdownHazard`, `machineColdExposureLossPct`, `applyFieldOperationCompletion` (till), `tillagePolicySettlement`, `stampMachineFuelQuality` (no caller). |
| Scheduler / Night caller | `createMachinerySystem` → `createSchedulerSystem` → `advanceWorkOrder`/`completeWorkOrder`; Night `rollMachineFireIgnition`, `rollBreakdown`, `applyMachineColdExposure`, `runScheduledMaintenance`, `settleMachineSpills`, `settleMachineFireCleanupsAtNight`. |
| Persisted state | `MachineState.condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`/`lastServiceOdometerKm`, `fuelTankL`, `winterDiesel`, `coldExposureNights`, `outOfService`, `readyTick`, `calibrationDays`, `lastCleanoutDay/YearIndex`, `attachmentId`/`configure.attachmentId`; `FieldState.compaction/deepCompaction/rootingDepthCm/residueKgHa/weedSeedbank/seedbedQuality/lastTillageYearIndex/lastTillageDay`; `WorkOrderState.status/pausedReason`. |
| Observation / alert | `get_machinery_status`, `get_upkeep`, `get_work_orders`, `get_field_status`, `get_notices`; alert codes `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `SERVICE_DUE`, `MACHINE_GROUNDED`, `FROZEN_GROUND`, `IMPLEMENT_STRUCTURAL_BREAK`, `COLD_EXPOSURE`, `IMPLEMENT_FOULED`. |
| Recovery action | Service, calibrate, repair, clean, lay-up, refuel, `manage_shop` parts/jobs, contractor hire. |
| Buyer / disposal gate | `sell_machine` (leased, lien, in-use, sprayer hygiene), `list_machine_auction`/`settle_machine_auction`, lender collateral re-derivation. |
| Ledger / NAV settlement | `postLedgerEntry` on fuel, repair, service, lay-up, clean, auction/sale; `computeNav` sums `resaleValueCents` (`realisticResaleValueCents`). |
| Exact symbols | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#scheduleMaintenance…`; `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#rollBreakdown`, `#recordMachineSpill`, `#stampMachineFuelQuality`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#rollMachineFireIgnition`. |
| Evidence class | source-verified (all anchors; catalog data committed-artifact). |

## Reachability by failure class

| Failure class | Reachable? | Path |
|---|---|---|
| Breakdown (wear/neglect/cold) | Yes | `applyMachineWear` → `breakdownHazard` (condition, service, debt, cold/PPE uplift) → `rollBreakdown` → `outOfService`, `readyTick`, pause, spill. |
| Misuse (wrong implement / excessive passes / wet / frozen / traffic override) | Yes | `createWorkOrder` accepts `trafficOverride`; `machineCapabilityVerdict` rejects incompatible mounts; `applyFieldOperationCompletion` prices wet/depth/pass damage. |
| Wrong configuration (underpowered / missing stamp / wrong ballast/tyres/depth / switch mid-order) | Yes | `configure_machine` → `checkMachineConfigure` → `IMPLEMENT_INCOMPATIBLE`; `machinePhysicsForOrder` reads ballast/tyre stamps. |
| Fire | Yes | Night `rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` → `settleMachineFireCleanup`. |
| Spill | Yes | `recordMachineSpill` (breakdown/fire) → `settleMachineSpills` → `containMachineSpill`/`cleanMachineSpill`. |
| Structural (shank/coupler/tyre/hydraulic) | Yes | Night till/deep-till structural roll (max 0.12) → `outOfService` + pause + `IMPLEMENT_STRUCTURAL_BREAK`. |
| Safety (qualification, fatigue, PPE, PTO/rollover/rock) | Partially | Qualification, fatigue, PPE-factor and incident rates live; no separate PTO/rollover event. |
| **Contamination (wrong fuel grade on machine)** | **No** | `stampMachineFuelQuality`/`fuelQualityUpliftPct` have no production writer; `refuel` only accepts gated lots and never writes `fuelContaminationPct`. Lot-level contamination gate exists (`fuelLotExitGate`). |
