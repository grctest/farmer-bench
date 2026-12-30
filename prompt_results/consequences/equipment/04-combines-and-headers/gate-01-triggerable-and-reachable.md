# Gate 1 — Triggerable and reachable

**Verdict: Partially functional (source-verified).** Core harvest/header/repair/Night
paths are reachable through registered tools. Two seam reads are unreachable from
any public caller: rock-trap engagement (F-01) and grain-path cleanout (F-02).

## Required proof per gate field

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `harvest_field` (field_work, phase `*`, order 18) with `headerId`/`header`, `mismatchOverride`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `frostOverride`, `use`; `configure_machine` (machinery, order 47.5) for header/attachment/combine settings; `activate_work_order`/`resume_work_order`; `calibrate_equipment` (69); `unload_grain` (71.5); `repair_machine` (46); `schedule_maintenance` (47); `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`; `sell_machine` (45); `refuel` (73); `clean_implement` (69.5); `manage_shop`; `respond_to_incident`; `manage_storage`; `plant_field` for the crop; `scout_field`/`stone_pick` work orders. |
| Registration / availability predicate | The entries are static members of `fieldWorkToolEntries`, `machineryToolEntries`, `machineryToolEntries` via `configureMachineToolEntry`, `repairToolEntries`, `machineryLogistics` and `machinery-configure`; `availableToolsForState` filters by phase (`harvest_field` is `*`; machinery mutations are M/A/E except status `*`), domain prerequisites and external-labor policy. See `lat.md/tool-catalog.md` "Machinery and labor". |
| Handler | `createHarvestWorkOrder` / `createZonedHarvestWorkOrder` in `src/farmbench/tools/registry-work-order-harvest.ts`; `configureMachineToolEntry` in `machinery-configure.ts`; `unloadGrainToolEntry`, `calibrateToolEntry`, `layUpToolEntry` in `machinery-logistics.ts`; `repairToolEntries` in `machinery-repair.ts`; `createOperationWorkOrder` in `registry-work-orders.ts`. |
| Engine mutation | `applyHarvestCompletion` → `harvestToInventory`; `combineLossFromSettings`; `headerMismatchOutcome`; `rockIngestionOutcome` + `applyHarvestDowntime`; `applyCombineLoss`; `createMachinerySystem` Night machine loop (`applyMachineWear`, `rollBreakdown`, `headerBreakageHazard`, `recordMachineSpill`, `rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineSpills`, `applyCalibrationConsequences`). |
| Scheduler / Night caller | `createSchedulerSystem` runs `runScheduler` then posts fuel/wear and calls `applyCropWorkOrderCompletion` when an order completes; `createMachinerySystem` runs the per-tick wear pass and the Night lay-up/cold/fire/spill/calibration passes. `scheduler/index.ts` re-validates `machineCapabilityVerdict` each tick (incl. header serviceability). |
| Persisted state | `MachineState` (`condition`, `engineHours`, `lastServiceEngineHours`, `calibrationDays`, `combineSettings`, `outOfService`, `readyTick`, `grainTankBu`/`grainTankCapacityBu`, `spill`, `laidUp`, `layUpYearIndex`, `rockTrap`) and `InventoryLotState` (`combineLossApplied`, `harvestReport`, `storageStructureId`, moisture/grade/value) plus `ledger.postings`, `notices`, `harvestSummaries`, `harvestLog`. |
| Observation / alert | `get_machinery_status` publishes condition, hours until service, `combineSettings`, calibration rows/`overdueKinds`, tank/fuel, `readyTick`, `partsStatus`, sale quote/NAV; `environmentalReadinessAlerts` raises cold-start, mud, laid-up, condition-service and lodging/stone alerts; Night/final notices include `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`, `MACHINE_FIRE`, `GRAIN_TANK_FULL`, `BIN_FULL`, `COMBINE_UNCALIBRATED`, `COMBINE_SETTINGS_LOSS`. |
| Recovery action | `configure_machine`, `calibrate_equipment`, `clean_implement`, `unload_grain`, `repair_machine`, `schedule_maintenance`, `manage_shop` (`order_parts`, `open_repair_job`, `complete_repair_job`), `stone_pick`, `dry_batch`/`aerate`, `lay_up_machine`/`unlay_machine`, `sell_machine`, `hire_contractor`. |
| Buyer / disposal gate | `settledLotPriceCents` and `effectiveGradeForLot` consume persisted lot quality; `machineSaleQuoteCents` + `auctionSettlement` consume condition/hours age; `sell_machine` refuses leased, in-use, liened and contaminated machines; `lienSaleGuard` / `lienSaleStatusForLot`. |
| Ledger / NAV settlement | Harvest completion mints one lot (`L-<orderId>`); rock/stone repairs debit `repairs`/credit `cash`; fire loss and cleanup post `losses`/`cash` once per fire; spill contain/cleanup post once per release; `computeNav` prices machinery at `resaleValueCents`, forced basis applies the 0.75 machinery haircut. |
| Exact source symbol(s) | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, `#createZonedHarvestWorkOrder`, `#parseHarvestSettingFields`; `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `#headerMismatchOutcome`, `#headerMismatchAtOrder`, `#rockIngestionOutcome`, `#applyHarvestDowntime`, `#harvestToInventory`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#postHarvestLedger`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#combineRotorLossPct`, `#crackedGrainDockPct`, `#headerBreakageHazard`, `#recordMachineSpill`, `#repairMachine`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`, `#applyCombineLoss`, `#rollMachineFireIgnition`, `#settleMachineFireLoss`, `#settleMachineSpills`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`. |
| Evidence class | `source-verified` throughout; catalog rows `committed-artifact`; tests listed in `verification.md` are `committed-artifact` (not executed). |

## Reachability gaps

1. **Rock-trap engagement (F-01, High).** `RockTrapState.engaged` (`state/foundation-seams.ts#RockTrapState`)
   has no writer in `src/`; `WorkOrderEffectData.rockTrapEngaged`
   (`scheduler/work-orders.ts:237`) is read by `applyHarvestCompletion` but is never set by a
   public tool; the scheduler calls `applyCropWorkOrderCompletion` with six arguments and omits
   the optional `rockTrapEngaged`. Consequently `rockIngestionOutcome` always sees
   `trapEngaged: false` (except for `CONTRACTOR`) and the "engaged trap shrugs rock" branch
   is unreachable.
2. **Grain-path cleanout (F-02, Medium-High).** `recordGrainPathCleanout` and
   `grainPathCleanoutMetFor` (`harvest.ts:736/799`) have zero non-test callers;
   `applyHarvestCompletion` never passes `grainPathCleanoutMet`, so the `grainPathCleanoutMet`
   lot field stays `undefined` and specialty cleanout is never enforced.
3. **Header wear/capability asymmetry (F-04, Low).** `workingHeaderMachineId`
   (`machinery-system.ts:247`) reads only order-level `effectData.headerId`/`configuredHeaderId`,
   while `machineCapabilityVerdict` (`machine-capability.ts:220-230`) also reads
   `machine.headerId`/`machine.configure?.headerId`. A configured-but-unnamed header passes the
   scope gate but never accrues wear or breakage.

## Positive / negative regressions (source-verified)

- Positive: calibrated combine + in-window settings + scoped header → `combineRotorLossPct`
  returns the `2%` base only when overdue; in-window calibrated pass yields full bushels
  (`entity-readiness/equipment-combine-class9.test.ts` "calibration clears the 2% base rotor loss").
- Negative: unacknowledged wrong crop header is refused `IMPLEMENT_INCOMPATIBLE` at order
  creation; `mismatchOverride:true` stamps an 18% quantity loss and 5% dockage once.
