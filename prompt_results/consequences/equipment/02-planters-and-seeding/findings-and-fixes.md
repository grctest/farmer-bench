# Findings and fixes — planters and seeding

Severity: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance/valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

- Prior F-P1 (seed/fertilizer contamination has no persisted identity or outlet gate): RESOLVED. `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind` plus persisted `SeedLotState.contamination` stamp, consumed at outlets by `src/farmbench/engine/crop-completion.ts#seedLotExitGate`. Contaminated lots carry identity into grading/refusal rather than selling as clean.
- Prior F-P2 (no fire or spill path for planter/seed/fertilizer): RESOLVED. Shared machinery seams now wired: Night `rollMachineFireIgnition`/`settleMachineFireLoss` in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` (`MACHINE_FIRE_CLEANUP_COST_CENTS`), and `recordMachineSpill`/`containMachineSpill`/`cleanMachineSpill` plus Night `settleMachineSpills` with `machineSpillCleanupQuoteCents`/`machineSpillSpreadShare`.
- Prior cleaning gap (no live fouling state/cost): RESOLVED. `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct` with `IMPLEMENT_FOULING_REFUSAL_PCT` refusal plus paid `#cleanImplementToolEntry` cleanout.
- Prior calibration-gap concerns: RESOLVED as wired. `planterSeedErrorPct`/`UNCALIBRATED_SEED_ERROR_PCT` (12 pct), `UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT` (8 pct), `seedRateErrorPct`, `unevenEmergencePenaltyPct`, Night `applyCalibrationConsequences`, plus window/frost/crusting/replant economics (`plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `FINAL_PLANTING_VOID_FACTOR`).
- Do not re-assert these gaps; the gates above verify them closed.

## Open findings

### F-P7 — Medium: potato seed-piece bruising/rot has no quality-specific path

- Finding: the potato planter's specialist failure (wrong cut seed, spacing, bruising/rot, missed potato window) settles through generic seed error and stand loss only. No bruise/rot-specific dockage symbol was found; the verified bruise symbol (`stoneBruiseDockagePct` in `src/farmbench/engine/soil-grading.ts`) is stone/harvest-scoped with `stoneDamageProbability`/`isStoneSensitiveCrop`, not seed-piece-scoped.
- Exact file/symbol: generic `src/farmbench/engine/calibration.ts#planterSeedErrorPct`; absent seed-piece bruise counterpart (contrast `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, different domain).
- Fix: add a seed-piece quality factor for `potato_planter_4row` (cut/bruise/rot share) consumed by planting settlement and lot grading, with a bounded paid recovery (re-cut seed, replant).
- Positive regression: plant bruised cut seed; assert stand loss plus lot dockage and a paid replant path, each posting once.
- Negative regression: plant certified cut seed correctly; assert no bruise flag, full stand, no alert, no extra posting.

### F-P8 — Low: precision-meter option economics rely on generic factory handling

- Finding: `precision_seed_meter` and weight options resolve through generic `resolveFactoryOptions`/`factoryOptionsAdjustments`/`machineWeightFuelUpliftPct`; no planter-specific quote line surfaces the metering benefit versus its cost before the order commits.
- Exact file/symbol: `src/farmbench/engine/machinery.ts#resolveFactoryOptions`, `#factoryOptionsAdjustments`, `#machineWeightFuelUpliftPct`.
- Fix: surface option-specific seed-error/fuel effects in the pre-plant quote observation.
- Positive regression: precision-meter option shows error reduction and cost pre-commit.
- Negative regression: base meter shows no option line and standard error curve.

## Verified as current (not findings)

- Catalog ids and operations (`planter_8row`, `planter_16row`, `potato_planter_4row`; `EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`; `buildStartingState`).
- Attachment/power gating (`configureMachineToolEntry`, `checkMachineConfigure`, `factoryOptionCapabilityMismatch`, `IMPLEMENT_INCOMPATIBLE`, `constructAttachmentGate`).
- Seed populations (`seedRateSeedsPerAcre`), planting settlement (`applyCropWorkOrderCompletion`), seedbed/downforce (`plantingSeedbedFactor`, `downForceEstablishmentFactor`), machine physics and compaction (`machinePhysicsForOrder`, `compactionUplift`).
- Wear/breakdown/grounding/work-rate/service (`applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, `MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM`, `machineryNeglectUpliftPct`).
- Fuel burn with reserve (`machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`), cold start/exposure (`coldStartFailureRisk`, `machineColdExposureLossPct`).
- Repair chain (`repairMachine`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairValueGainCents`, `repairNetNavCents`, shop `orderParts`/`openRepairJob`/`completeRepairJob`, `maintenanceDue`).
- Scheduler/ledger/NAV (`WORK_ORDER_OPERATIONS`, `advanceWorkOrder`, `completeWorkOrder`, `createSchedulerSystem`, `operatorQualifiedForOperation`, `autoResumeDecision`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`).
- Sale/auction, lay-up year scope, custom-hire window, work windows (`machineSaleQuoteCents`, `auctionSettlement`, `laidUp`/`layUpYearIndex`, `quoteCustomHireReplacement`, `customHireWindowAvailable`, `assessWorkWindow`).
