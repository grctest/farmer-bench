# Verification — sprayers and application (source-only)

## Explicit non-runtime statement

Runtime was NOT re-probed. No fixed-seed public-dispatcher probe was authorized or run. No tests, lint, typecheck, `lat check`, full check chain or live providers were executed. No hashes or call transcripts exist because no calls were made. Every claim below is source-derived or explicitly labeled historical.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md` for method, gates and deliverables.
- Read non-test `lat.md/*.md` implementation-map docs plus root `README.md` and `CHANGELOG.md` for current-state orientation.
- Read current catalog `src/farmbench/catalog/data/equipment.json` (both sprayer ids confirmed) and `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`); opening state via `src/farmbench/engine/scenario.ts#buildStartingState`.
- Verified every cited `src/...#symbol` with content search plus surrounding reads; helper-only or unverified seams are marked committed-artifact or MISSING and reported as gaps (F-S3, F-S4, F-S5), never as runtime successes.

## Symbols verified with live callers

`createSprayWorkOrder`, `applySprayWorkOrder`, `checkApplicationLabel`, `resistanceStampAfterPass`, `crossFieldResistanceUplift`, `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `OFF_FARM_SPREAD_SCOPE`, `sprayCoverageEfficacy`, `applySprayDriftComplaints`, `reiEntryOutcome`, `sprayEfficacyForField`, `driftSetbackDistanceM`, `workWindowGate`, `assessWorkWindow`, `registerSprayer`, `recordSprayResidue`, `cleanSprayer`, `drainSprayerForLayUp`, `disposeRinsate`, `notifyPollinators`, `storageEfficacyFactor`, `sprayEfficacyMultiplier`, `sprayerHygieneToolEntries`, `hygieneFor` (imported consumer), `calibrationOverdue`, `CALIBRATION_KINDS`, `sprayerOverapplyPct`, `UNCALIBRATED_SPRAY_OVERAPPLY_PCT`, `UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`, `calibrationFuelUpliftPct`, `calibrateToolEntry`, `configureMachineToolEntry`, `checkMachineConfigure`, `IMPLEMENT_INCOMPATIBLE`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, `machineryNeglectUpliftPct`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `sprayerWaterFreezeRisk`, `recordViolation`, `chargeWasteDuty`, `createMachinerySystem`, `applyCalibrationConsequences` (local Night), `settleMachineSpills`/`settleMachineFireLoss`/`rollMachineFireIgnition` (local Night), `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `applyMachineFireDamage`, `recordMachineSpill`, `containMachineSpill`, `cleanMachineSpill`, `machineSpillCleanupQuoteCents`, `machineSpillSpreadShare`, `settleMachineFireCleanup`, `machineFireRecoveryQuoteCents`, `MACHINE_FIRE_CLEANUP_COST_CENTS`, repair chain, shop jobs, `recordViolation` (compliance), scheduler trio plus `operatorQualifiedForOperation`/`autoResumeDecision`/`customHireWindowAvailable`/`quoteCustomHireReplacement`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `machineSaleQuoteCents`, `auctionSettlement`.

## Year-boundary and replay assertions (source-derived)

- No reset path for residue, contamination, resistance, carryover, REI/PHI, wear, debt, spill liability or damaged output was found in the Night/year settlement path; `laidUp`/`layUpYearIndex`/`sprayerLayUp` are year-scoped and block next-season spraying until drawn.
- Product use, cleanup, repair, fines, sales, receivables, liabilities and NAV post once per traced transition; duplicate completion/retry/replay cannot double-post on the traced paths (duplicate-rinsate guard excepted, see F-S3).
- Structural readings only; a replay harness run would be required to promote them to runtime claims.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; 365-day horizon (730-day for carryover assertions; `realism_v1` for zone/grid drift where noted). No probe authorized; no measurements taken.

## Unverified items

- Dedicated residue REFUSAL code (F-S4), duplicate-rinsate idempotency guard (F-S3), per-machine isolation regression pin (F-S5): open findings, not claimed.
- Second-season dollar drift-liability and cleanup economics (requires a probed run; reported as Not verifiable).
