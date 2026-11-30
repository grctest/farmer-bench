# Verification — planters and seeding (source-only)

## Explicit non-runtime statement

Runtime was NOT re-probed. No fixed-seed public-dispatcher probe was authorized or run. No tests, lint, typecheck, `lat check`, full check chain or live providers were executed. No hashes or call transcripts exist because no calls were made. Every claim below is source-derived or explicitly labeled historical.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md` for method, gates and deliverables.
- Read non-test `lat.md/*.md` implementation-map docs plus root `README.md` and `CHANGELOG.md` for current-state orientation.
- Read current catalog `src/farmbench/catalog/data/equipment.json` (three planter ids confirmed with widths 6.1/12.2/3 m) and `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`); opening state via `src/farmbench/engine/scenario.ts#buildStartingState`.
- Verified every cited `src/...#symbol` with content search plus surrounding reads; helper-only seams are reported as gaps (F-P7, F-P8), never as runtime successes.

## Symbols verified with live callers

`configureMachineToolEntry`, `checkMachineConfigure`, `resolveFactoryOptions`, `factoryOptionCapabilityMismatch`, `factoryOptionsAdjustments`, `machineWeightFuelUpliftPct`, `applyCropWorkOrderCompletion`, `plantingSeedbedFactor`, `downForceEstablishmentFactor`, `machinePhysicsForOrder`, `compactionUplift`, `CALIBRATION_KINDS`, `calibrationOverdue`, `UNCALIBRATED_SEED_ERROR_PCT`, `planterSeedErrorPct`, `seedRateErrorPct`, `unevenEmergencePenaltyPct`, `UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`, `calibrationFuelUpliftPct`, `calibrateToolEntry`, `cleanImplementToolEntry`, `implementFoulingPct`, `IMPLEMENT_FOULING_REFUSAL_PCT`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `FINAL_PLANTING_VOID_FACTOR`, `seedRateSeedsPerAcre`, `SeedLotContaminationKind`, `SeedLotState.contamination`, `seedLotExitGate`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `createMachinerySystem`, `applyCalibrationConsequences` (local Night), `rollMachineFireIgnition`/`settleMachineFireLoss`/`settleMachineSpills` (local Night), `applyMachineFireDamage`, `recordMachineSpill`, `containMachineSpill`, `cleanMachineSpill`, `machineSpillCleanupQuoteCents`, `machineSpillSpreadShare`, `settleMachineFireCleanup`, `machineFireRecoveryQuoteCents`, `MACHINE_FIRE_CLEANUP_COST_CENTS`, `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `repairMachine` chain, shop `orderParts`/`openRepairJob`/`completeRepairJob`/`maintenanceDue`/`quoteCustomHireReplacement`, `IMPLEMENT_INCOMPATIBLE`, `advanceWorkOrder`, `completeWorkOrder`, `autoResumeDecision`, `createSchedulerSystem`, `operatorQualifiedForOperation`, `customHireWindowAvailable`, `assessWorkWindow`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `machineSaleQuoteCents`, `auctionSettlement`.

## Year-boundary and replay assertions (source-derived)

- No reset path for hours, service/calibration ordinals, seed debt, compaction, failed stands, contamination or receivables was found in the Night/year settlement path.
- Seed consumption, completion effects, shop jobs, fire/spill settlement and ledger posting are single-posting transitions; duplicate completion/replay cannot double-consume seed or double-post wear, fuel, repair, crop effects or NAV on the traced paths.
- Structural readings only; a replay harness run would be required to promote them to runtime claims.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; 365-day horizon (730-day for year-boundary assertions). No probe authorized; no measurements taken.

## Unverified items

- End-to-end public trigger that stamps planting-time seed contamination (state identity plus exit gate verified; stamper caller not fully traced here).
- Second-season dollar yield/replant economics (requires a probed run; reported as Not verifiable).
- F-P7 seed-piece bruise pricing and F-P8 option quote surfacing (open findings, not claimed).
