# Verification — tractors and drawbar implements (source-only)

## Explicit non-runtime statement

Runtime was NOT re-probed. No fixed-seed public-dispatcher probe was authorized or run. No tests, lint, typecheck, `lat check`, full check chain or live providers were executed. No hashes or call transcripts exist because no calls were made. Every claim below is source-derived or explicitly labeled historical.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md` for method, gates and deliverables.
- Read non-test `lat.md/*.md` implementation-map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`) plus root `README.md` and `CHANGELOG.md` for current-state orientation.
- Read current catalog `src/farmbench/catalog/data/equipment.json` (machines list; six ids confirmed) and `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`); opening state via `src/farmbench/engine/scenario.ts#buildStartingState`.
- Verified every cited `src/...#symbol` with content search plus surrounding reads in this pass; absent/helper-only seams are reported as gaps (F-T5, F-T6), never as runtime successes.

## Symbols verified with live callers

`configureMachineToolEntry`, `checkMachineConfigure`, `resolveFactoryOptions`, `factoryOptionCapabilityMismatch`, `factoryOptionsAdjustments`, `machineWeightFuelUpliftPct`, `machinePhysicsForOrder`, `applyFieldOperationCompletion`, `TILL_SETTINGS_DEFAULTS`, `tillagePolicyFor`, `tillagePolicySettlement`, `compactionUplift`, `applyMachineWear`, `rollBreakdown`, `breakdownHazard`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, `MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM`, `machineryNeglectUpliftPct`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `CALIBRATION_KINDS`, `calibrationOverdue`, `tyreFuelUpliftPct`, `cultivatorDepthFuelUpliftPct`, `calibrationFuelUpliftPct`, `calibrateToolEntry`, `implementFoulingPct`, `IMPLEMENT_FOULING_REFUSAL_PCT`, `cleanImplementToolEntry`, `repairMachine`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairValueGainCents`, `repairNetNavCents`, `machineSaleQuoteCents`, `auctionSettlement`, `orderParts`, `openRepairJob`, `completeRepairJob`, `maintenanceDue`, `IMPLEMENT_INCOMPATIBLE`, `constructAttachmentGate`, `advanceWorkOrder`, `completeWorkOrder`, `WORK_ORDER_OPERATIONS`, `createSchedulerSystem`, `operatorQualifiedForOperation`, `autoResumeDecision`, `createMachinerySystem`, `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `rollMachineFireIgnition` (local Night), `settleMachineFireLoss` (local Night), `settleMachineSpills` (local Night), `applyMachineFireDamage`, `recordMachineSpill`, `containMachineSpill`, `cleanMachineSpill`, `machineSpillCleanupQuoteCents`, `machineSpillSpreadShare`, `fuelQualityUpliftPct`, `stampMachineFuelQuality`, `machineFireRecoveryQuoteCents`, `settleMachineFireCleanup`, `MACHINE_FIRE_CLEANUP_COST_CENTS`, `quoteCustomHireReplacement`, `customHireWindowAvailable`, `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `resistanceStampAfterPass`, `crossFieldResistanceUplift`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assessWorkWindow`.

## Year-boundary and replay assertions (source-derived)

- No reset path for condition, hours, odometer, calibration ordinals, service debt, repair debt, fuel grade, compaction, residue, seedbed or contamination was found in the Night/year settlement path; lay-up is year-scoped by `layUpYearIndex` and does not create a phantom next-season slot.
- Fire cleanup, spill settlement, shop completion, work-order completion and ledger posting are each single-posting transitions; duplicate completion/replay cannot double-charge or double-heal on the traced paths.
- These are structural readings, not execution proofs; a replay harness run would be required to promote them to runtime claims.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; 365-day horizon (730-day for year-boundary assertions). No probe authorized; no measurements taken.

## Unverified items

- Exact Night fire ignition cadence effects and spill creation triggers (system-driven; no dedicated public trigger tool traced).
- End-to-end second-season dollar economics (requires a probed run; reported as Not verifiable).
- F-T6 part-specific structural pricing and F-T5 quote-time uplift surfacing (open findings, not claimed).
