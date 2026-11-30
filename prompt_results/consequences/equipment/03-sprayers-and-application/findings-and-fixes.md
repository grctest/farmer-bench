# Findings and fixes — sprayers and application

Severity: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance/valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

- Prior F-01 (sprayer/chemical fire consequence has no live caller): RESOLVED. Shared machinery fire seam is live: Night `rollMachineFireIgnition` under `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY` (0.02) in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, local `settleMachineFireLoss`, and `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` with `machineFireRecoveryQuoteCents` and `MACHINE_FIRE_CLEANUP_COST_CENTS` (4,500c). Applies to sprayers as machines; no sprayer-specific ignition tool exists or is claimed.
- Prior F-02 (boom spill containment and reporting-threshold chain partial): RESOLVED as wired. `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` plus Night `settleMachineSpills`, combined with legal rinsate disposal (`src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`) and waste duty/inspection (`src/farmbench/engine/waste-system.ts#chargeWasteDuty`). Containment quote, cleanup cost, spread share and idempotent history present.
- Prior calibration/hygiene/label gaps: RESOLVED as wired. `sprayerOverapplyPct`/`UNCALIBRATED_SPRAY_OVERAPPLY_PCT` (15 pct), `UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`, `checkApplicationLabel`, `sprayCoverageEfficacy`, `applySprayDriftComplaints`, `reiEntryOutcome`, `registerSprayer`/`recordSprayResidue`/`cleanSprayer`/`drainSprayerForLayUp`/`disposeRinsate`/`notifyPollinators`/`storageEfficacyFactor`/`sprayEfficacyMultiplier`, `resistanceStampAfterPass`/`crossFieldResistanceUplift`/`RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `OFF_FARM_SPREAD_SCOPE` (`farm_only`), `sprayerWaterFreezeRisk` plus year-scoped `sprayerLayUp`.
- Do not re-assert these gaps; the gates above verify them closed.

## Open findings

### F-S4 — Medium: severe-residue refusal rides dockage, not a dedicated refusal code (carried, narrowed)

- Finding: residue flows through grade/dockage (`settledLotPriceCents`, `effectiveGradeForLot` pattern) rather than a dedicated residue REFUSAL gate comparable to harvest mismatch gates. No weaker-outlet laundering was found, so this is severity of refusal, not absence of consequence.
- Exact file/symbol: MISSING — dedicated residue REFUSAL code (contrast `IMPLEMENT_INCOMPATIBLE` in `src/farmbench/core/errors.ts` for pairing refusal); present: `src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`, `#storageEfficacyFactor`.
- Fix: add a residue refusal code (or document dockage-only intent) consumed uniformly by every outlet gate.
- Positive regression: clean lot sells at full grade with no residue flag.
- Negative regression: heavily contaminated lot to every outlet; assert refusal-or-max-dockage uniformly with no weaker-outlet premium.

### F-S3 — Low: duplicate rinsate idempotency guard not verified (carried, narrowed)

- Finding: `disposeRinsate` and the hygiene tool entries exist with fee posting, but a dedicated duplicate-rinsate-record guard was not verified in this pass, so double-clean/double-record behavior remains an agent-friction point rather than a proven safe path.
- Exact file/symbol: `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`; MISSING — verified duplicate-rinsate idempotency guard.
- Fix: add an idempotency guard on rinsate records (or pin the once-only behavior in a spec note plus regression).
- Positive regression: single clean posts one fee.
- Negative regression: duplicate rinsate record; assert second call fails safely or is idempotent with one ledger posting.

### F-S5 — Low: per-machine isolation rests on convention (carried, narrowed)

- Finding: residue is recorded per machine/field (`registerSprayer`, `recordSprayResidue`), but an explicit regression pinning that cleaning machine A preserves machine B contamination was not verified in this pass.
- Exact file/symbol: `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`, `#recordSprayResidue`, `#cleanSprayer`.
- Fix: pin per-machine isolation with a dedicated regression (clean A, assert B unchanged).
- Positive regression: clean A improves A only.
- Negative regression: clean A; assert B contamination unchanged with no extra posting.

## Verified as current (not findings)

- Catalog ids (`sprayer_self_propelled`, `sprayer_pull_60ft`), `EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`, `buildStartingState`.
- Public spray path (`createSprayWorkOrder`, field-work dispatch), label/tank-mix gates (`checkApplicationLabel`), work windows (`workWindowGate`, `assessWorkWindow`), drift (`driftSetbackDistanceM`, `applySprayDriftComplaints`), REI (`reiEntryOutcome`), efficacy (`sprayCoverageEfficacy`, `sprayEfficacyForField`).
- Calibration (`CALIBRATION_KINDS`, `calibrationOverdue`, `sprayerOverapplyPct`, fuel uplifts) with Night `applyCalibrationConsequences`.
- Wear/breakdown/service/fuel/cold (`applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, intervals, `machineryNeglectUpliftPct`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `sprayerWaterFreezeRisk`).
- Repair chain and shop (`repairMachine` family, `orderParts`, `openRepairJob`, `completeRepairJob`, `maintenanceDue`), lay-up year scope, custom hire (`quoteCustomHireReplacement`, `customHireWindowAvailable`).
- Compliance and waste (`recordViolation`, `chargeWasteDuty`), scheduler (`WORK_ORDER_OPERATIONS`, `advanceWorkOrder`, `completeWorkOrder`, `createSchedulerSystem`, `operatorQualifiedForOperation`, `autoResumeDecision`), ledger/scoring (`postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`), sale/auction (`machineSaleQuoteCents`, `auctionSettlement`).
