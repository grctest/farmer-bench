# Gate 1 - Triggerable and reachable

**Verdict: Partially functional.** Public harvest, configuration, maintenance,
repair, lay-up and Night paths reach many combine/header omissions, delays,
mismatches, breakage and fire cases, but not every required case. The rock trap
cannot be engaged, a machine spill cannot be produced or contained, the opening
combine's tank cannot fill, and the zoned (default) harvest path does not reach
the acknowledged header-mismatch or rock/stone consequences.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | `harvest_field` (`field_work`; args `fieldId`, `headerId`, `mismatchOverride`, `cylinderConcaveMm` 0-30, `fanRpm` 400-1500, `groundSpeedKph` 2-12, `rotorSpeedRpm`, `sieveOpeningMm`, `frostOverride`, `trafficOverride`, `machine_id`, `operator`), `configure_machine` (`machinery`; `machineId`, `headerId`, `attachmentId`, `cropId`, combine settings), `calibrate_equipment` (`kind` combine/tyres), `repair_machine`, `manage_shop`, `schedule_maintenance`, `lay_up_machine`/`unlay_machine`, `unload_grain`, `refuel`, `clean_implement`, `manage_harvest`, `manage_contractor`/`hire_contractor`. |
| Registration/availability predicate | `TOOL_REGISTRY` sorted; `availableToolsForState` filters by phase and domain. All above are `M/A/E` (status `*`); `harvest_field` needs a mature stand and catalog crop; `unload_grain` needs a machine with `grainTankCapacityBu`; `configure_machine` header binding needs an owned fleet record via `resolveFleetBinding`; `calibrate_equipment` needs an applicable catalog kind. |
| Handler | `registry/field-work.ts#fieldWorkToolEntries` -> `registry-work-order-harvest.ts#createHarvestWorkOrder`/`#createZonedHarvestWorkOrder`; `machinery-configure.ts#configureMachineToolEntry`; `machinery-logistics.ts#calibrateToolEntry`, `#unloadGrainToolEntry`, `#layUpToolEntry`, `#unLayUpToolEntry`; `machinery-repair.ts#repairToolEntries`; `machinery.ts#machineryToolEntries` (`schedule_maintenance`); `shop.ts#shopToolEntries`. |
| Engine mutation | Work order creation + activation; `machinery.ts#checkMachineConfigure`; `machinery-system.ts#createMachinerySystem` per-tick wear/breakdown/fire/calibration/combine pass; `crop-completion-harvest.ts#applyHarvestCompletion` (whole-field) or `crop-zone-commit.ts#settleZonedHarvest` + `crop-zones.ts#harvestZone` (zoned); `harvest.ts#applyHarvestDowntime`; `machinery.ts#applyMachineFireDamage`. |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` dispatches and completes; Night `createMachinerySystem` runs `rollMachineFireIgnition`, `applyCalibrationConsequences`, `applyCombineLoss`, `settleMachineFireLoss`, `settleMachineSpills`, `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`. |
| Persisted state | Work order (`status`, `machineId`, `operatorId`, `zones`, `effectData`, `pausedReason`), machine (`condition`, `engineHours`, `combineSettings`, `calibrationDays`, `outOfService`, `readyTick`, `headerId`, `configure`, `grainTankBu`/`grainTankCapacityBu`, `laidUp`, `coldExposureCount`, `lastFireEventId`), inventory lot (`combineLossApplied`, `grade`, `moisturePct`, `storageQuality`, wet-holding), ledger/`finance.cashCents`, field residue/history, notices. |
| Observation/alert | `get_machinery_status` (condition, hours, service, cold risk, calibration, ready tick, parts status, sale quote), notices `COMBINE_SETTINGS_LOSS`, `MACHINE_GROUNDED`, `SERVICE_DUE`, `MACHINE_FIRE`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK`, `FUEL_RESERVE_LOW`, `BIN_FULL`, `COMBINE_SETTINGS_LOSS`, `IMPLEMENT_STRUCTURAL_BREAK`, `MACHINE_SPILL` (only if a spill exists). |
| Recovery action | `configure_machine` (header/settings), `calibrate_equipment`, `repair_machine`, `manage_shop` (parts/bay), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`, `refuel`, `unload_grain`, `dry_batch`/`manage_storage`, `hire_contractor`, `sell_machine`/auction. |
| Buyer/disposal result | Grain: `market-sale-paths.ts#settledLotPriceCents` + `drying.ts#effectiveGradeForLot`; storage contamination: `storage-logistics.ts#storagePestBuyerGate`; machine: `machinery.ts#machineSaleQuoteCents` -> `auctionSettlement`; collateral: `lender.ts#resolveCollateralValueCents`. |
| Ledger/NAV settlement | Harvest mint + ledger in `applyHarvestCompletion`/zone commit; repairs `repairs`/cash once-keyed (`ledger.ts#repairLedgerOnceKey`); fire loss/cleanup once keys; auction proceeds; NAV machinery bucket `scoring.ts#computeNav` sums `resaleValueCents`, forced basis 0.75. |
| Exact source symbol | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/harvest.ts#headerMismatchAtOrder`, `#combineLossFromSettings`, `#rockIngestionOutcome`; `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId`, `#rollMachineFireIgnition`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`. |
| Evidence class | source-verified; catalog rows committed-artifact (`equipment.json`). No runtime probe. |

## Required case coverage

| Case | Reachable? | Evidence |
|---|---|---|
| Omission/delay: late harvest, over-window, wet/lodged | Yes | `harvestDelayDays`, `moistureCoupledHarvestLossPct`, `harvestShatterFactor`, `canolaShatterPct`, `dryBeanPodShatterLb` in both whole-field and zoned settlement. |
| Wrong configuration: wrong header/crop | Yes | `headerCompatibilityForCrop` refusal at order creation; `machineCapabilityVerdict` `IMPLEMENT_INCOMPATIBLE` at binding. |
| Acknowledged mismatch with priced loss | Only whole-field | `createHarvestWorkOrder` stamps `headerMismatch`; `harvestToInventory` prices 18% + 5%; zoned `settleZonedHarvest` never reads it. |
| Header on non-combine | Yes | `checkMachineConfigure` refuses `headerMount: 'combine'` unless `powerUnitKind === 'combine'`. |
| Rotor/cracked settings | Yes | `combineLossFromSettings` in both harvest paths; machine settings persist through `configure_machine`. |
| Rock ingestion | Only whole-field | `rockIngestionOutcome` + `postHarvestLedger`; zoned path has no rock handling (grep count 0 in `crop-zone-commit.ts`). |
| Rock trap engaged | No | `rockTrap.engaged` has no tool or Night writer (no `rockTrap` reference in `src/farmbench/tools`). |
| Breakdown: combine/header | Yes | `breakdownHazard`/`headerBreakageHazard` in the Night wear pass; order paused `machine breakdown`. |
| Fire | Power unit only | `rollMachineFireIgnition` covers `order.machineId`/`workingMachineId`, not `workingHeaderMachineId`; event fire targets the bound power unit. |
| Spill | No | `recordMachineSpill`/`containMachineSpill` have no caller and no tool. |
| Contamination: wet/moldy/mixed lots | Yes | `withWetHoldingClockAtHarvest`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, co-storage night stamps, `storagePestBuyerGate`. |
| Grain-path/specialty cleaning | No live combine path | `recordGrainPathCleanout`/`grainPathCleanoutMetFor` have no caller; `clean_implement` refuses combines and headers (`CLEANABLE_KINDS` = tillage, planter). |
| Tank/unload | Unreachable on opening combine and zoned path | `scenario.ts#buildStartingState` stamps no `grainTankCapacityBu`; `unloadGrainToolEntry` refuses without it; `applyHarvestCompletion` tank accrual needs it; zoned commit never accrues. |
| Safety: operator qualification/fatigue/PPE | Yes | `operatorQualifiedForOperation`, `workerAvailable`, `ppeHazardFactor`; pivot fire adds operator fatigue. No header-specific injury gate exists. |
| Paid repair | Yes | `repair_machine`, `manage_shop`, `schedule_maintenance`, fire cleanup. |
| Buyer refusal | Yes | Grade/refusal paths at every outlet; see gate 8. |
