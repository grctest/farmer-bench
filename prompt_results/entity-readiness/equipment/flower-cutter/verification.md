# Verification - flower cutter

Source-only audit; runtime **not re-probed**. No test suite, check chain,
dispatcher probe or live provider was run, per the batch rules.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-fc-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line, barn/machine shed) |
| Horizon | 365 days |

## Method

Read the relevant non-test `lat.md/` documents plus root `README.md` and
`CHANGELOG.md`; re-derived status from current source along catalog -> registry
-> availability -> handler -> engine -> scheduler/Night -> observation ->
ledger/NAV -> invariants. Claims are labelled source-verified /
committed-artifact / runtime-probed / historical; none is runtime-probed.

The prompt's opening paragraph says no `flower_cutter` entry exists, while its
own "Current implementation notes" record that this was resolved. Source is the
authority: `src/farmbench/catalog/data/equipment.json` contains the row with the
exact `[cut_flowers, sunflower_flowers]` scope, so the stale premise is not
re-reported.

## Files and symbols read

- `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#MachineSchema`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`
- `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#machineWorkRateFactor`, `#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#machineLaidUpForYear`, `#defaultFuelCapacityL`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#applyCalibrationConsequences`
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `#harvestImplementCoversCrop`
- `src/farmbench/engine/application-constraints.ts#flowerHarvestHeaderAllowed`, `#constructAttachmentGate`
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation`; `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#postFlowerCutLabour` caller (line 1517); `src/farmbench/engine/harvest.ts#harvestToInventory`
- `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `#FLOWER_COOLER_CAPITAL_CENTS`
- `src/farmbench/engine/labor.ts#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`, `#postFlowerCutLabour`, `#flowerCutPostingKey`, `#fatigueGainForHours`, `#workerAvailable`, `#settleWorkerPay`, `#OWNER_LABOR_COST_CENTS_PER_HOUR`; `src/farmbench/engine/labor-system.ts#createLaborSystem`
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`, `#buy_machine`, `#lease_machine`, `#sell_machine`, `#deliveredCalibrationDays`, `#catalogFuelStamp`, `#loaderFuelStamp`
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `machinery-repair.ts#repairToolEntries`; `machinery-auction.ts#auctionToolEntries`; `machinery-logistics.ts#lay_up_machine`, `#unlay_machine`, `#draw_machine_from_layup`, `#calibrateToolEntry`
- `src/farmbench/engine/observe-views.ts#projectInfrastructureView`; `src/farmbench/engine/observe-alerts.ts` (flower cooler rows)
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#assembleNav`, `#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`

## Limitations

No runtime execution; no economic run; 365-day repeatability unverified.
