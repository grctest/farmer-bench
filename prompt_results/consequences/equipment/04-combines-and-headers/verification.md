# Verification — combines and headers (source-only)

## Explicit non-runtime statement

Runtime was NOT re-probed. No fixed-seed public-dispatcher probe was authorized or run. No tests, lint, typecheck, `lat check`, full check chain or live providers were executed. No hashes or call transcripts exist because no calls were made. Every claim below is source-derived or explicitly labeled historical.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md` for method, gates and deliverables.
- Read non-test `lat.md/*.md` implementation-map docs plus root `README.md` and `CHANGELOG.md` for current-state orientation.
- Read current catalog `src/farmbench/catalog/data/equipment.json` (all four ids confirmed with widths, rates, tank sizes) and `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`); opening state via `src/farmbench/engine/scenario.ts#buildStartingState`.
- Verified every cited `src/...#symbol` with content search plus surrounding reads; unverified seams are marked committed-artifact or MISSING and reported as gaps (F-C2, F-C4), never as runtime successes.

## Symbols verified with live callers

`configureMachineToolEntry`, `checkMachineConfigure`, `headerCoversCrop`, `headerCompatibilityForCrop`, `headerMismatchAtOrder`, `combineRotorLossPct`, `crackedGrainDockPct`, `combineLossFromSettings`, `hasCombineLossApplied`, `harvestToInventory`, `rockIngestionOutcome`, `applyHarvestDowntime`, `ROCK_INGESTION_DAMAGE_CENTS`, `ROCK_INGESTION_DOWNTIME_DAYS`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `stoneBruiseDockagePct`, `stoneDamageProbability`, `isStoneSensitiveCrop`, `applyHarvestCompletion`, `unloadGrainToolEntry`, `storageCapacityAvailable`, `storedQuantityInStructure`, `effectiveGradeForLot`, `mycotoxinRiskIndex`, `settledLotPriceCents`, `headerBreakageHazard`, `isHeaderMachine`, `calibrationOverdue`, `UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`, `calibrationFuelUpliftPct`, `calibrateToolEntry`, `cleanImplementToolEntry`, `implementFoulingPct`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, `machineryNeglectUpliftPct`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `repairMachine` chain, shop jobs, `IMPLEMENT_INCOMPATIBLE`, `createSchedulerSystem`, `operatorQualifiedForOperation`, `autoResumeDecision`, `customHireWindowAvailable`, `quoteCustomHireReplacement`, `createMachinerySystem`, `applyCombineLoss`/`applyCalibrationConsequences`/`settleMachineSpills`/`settleMachineFireLoss`/`rollMachineFireIgnition` (local Night), `completeReadyRepairs` (local), `workingMachineId`/`workingHeaderMachineId` (local), `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `applyMachineFireDamage`, `recordMachineSpill`, `containMachineSpill`, `cleanMachineSpill`, `machineSpillCleanupQuoteCents`, `machineSpillSpreadShare`, `settleMachineFireCleanup`, `machineFireRecoveryQuoteCents`, `MACHINE_FIRE_CLEANUP_COST_CENTS`, `assessWorkWindow`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `machineSaleQuoteCents`, `auctionSettlement`.

## Year-boundary and replay assertions (source-derived)

- No reset path for wear, settings, repair debt, lot grade/contamination, wet holding, spoilage or lost sale value was found in the Night/year settlement path; lay-up is year-scoped and returns no phantom slot.
- `hasCombineLossApplied` plus deterministic lot ids make duplicate loss/dockage structurally once-only across completion and Night hooks; shop, fire/spill, unload and ledger transitions are single-posting on the traced paths.
- Structural readings only; a replay harness run would be required to promote them to runtime claims.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; 365-day horizon (730-day for stored-lot/year-memory assertions; `realism_v1` for zoned harvest where noted). No probe authorized; no measurements taken.

## Unverified items

- Cross-lot heating contagion coupling inside one structure (F-C4) and harvest-specific grain-path cleanout record (F-C2): open findings, not claimed.
- Second-season dollar harvest/dockage/drying economics (requires a probed run; reported as Not verifiable).
