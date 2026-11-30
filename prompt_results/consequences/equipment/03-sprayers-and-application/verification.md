# Verification — 03-sprayers-and-application

Source-only audit. Runtime was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run.

## Run identity

- Seeds 1, 2, 3; standard ruleset; observability full; perturbation baseline; 365-day horizon (730-day for carryover/year-boundary rows); realism_v1 for zoned/grid-specific drift and buffers where applicable.
- No authorized fixed-seed public-dispatcher probe; no call hashes to record.

## Source checks performed

- Read the prompt file, `prompts/consequences/README.md` (10 gates, matrix columns, anti-disappearance/anti-laundering rules), relevant non-test `lat.md/*.md` docs, root README/CHANGELOG context, and the listed source anchors.
- Every `src/...#symbol` cited was verified present via read/grep before citing; only real ids/symbols are cited and missing seams are marked MISSING.

## Symbols verified (sample)

- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`
- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`; `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`
- `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; `#resistanceFactorAfterSpray`; `#firstTankMixConflict`; `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- machineId + equipmentId; hygiene register; `laidUp` / `layUpYearIndex`
- `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts`; `src/farmbench/engine/work-windows.ts#workWindowGate`
- `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `#disposeRinsate`; `src/farmbench/engine/machinery.ts#repairMachine`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
- `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`
- `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue`; `#recordContamination`; `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`
- activation path + Night tick
- residue + contaminationFactor persisted; spill-release object MISSING
- `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts`; `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE`
- `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `#disposeRinsate`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `#calibrationKindsForMachine`
- `src/farmbench/engine/calibration.ts#calibrationOverdue`
- `src/farmbench/engine/calibration.ts#sprayerOverapplyPct`; `#calibrationFuelUpliftPct`
- `src/farmbench/engine/calibration.ts#UNCALIBRATED_SPRAY_OVERAPPLY_PCT`; `#sprayerAppliedRateErrorPct`; `#UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`; `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`; `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`
- `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`
- calibration registry; `RESISTANCE_SAME_MODE_TRIP` trip counter
- calibration/service alerts with `enablingTool`
- `calibrate_equipment` handler; once-only application
- `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`
- `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH`; `src/farmbench/engine/weather.ts#driftSetbackDistanceM`; `src/farmbench/engine/work-windows.ts#workWindowGate`
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`; `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`; `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome`
- `src/farmbench/engine/weather.ts#driftDepositionFactor`; `src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`; `#pollinatorNoticeActive`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- field/neighbor/worker/waste state
- `src/farmbench/engine/work-windows.ts#assessWorkWindow`; hygiene alerts
- `src/farmbench/engine/waste-system.ts#chargeWasteDuty`
- `src/farmbench/engine/drying.ts#effectiveGradeForLot`
- `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp`; `#inventoryPesticide`
- lay-up guard (`laidUp`, `layUpStructureId`, `sprayerLayUp`)
- `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp`; `#storageEfficacyFactor`
- `src/farmbench/engine/machinery.ts#sprayerWaterFreezeRisk`; `#machineColdExposureLossPct`
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- year-boundary persisted state (no reset)

## Year-boundary and replay assertions

- Year-boundary: residue, contamination, resistance, carryover, REI/PHI, wear, debt, lot provenance/quality, wet holding, receivables, penalties and buyer standing persist across the crop-year rollover with no silent reset; the same buyer/disposal gate applies after rollover.
- Replay: deterministic ids (harvest lot ids, hauling `L-<order.id>-ELEV` receipts, completion flags such as `hasCombineLossApplied`) converge dual completion/Night hooks idempotently; the ledger posts once; NAV is durable via `computeNav` / `forcedLiquidationNav` / `scoreFarmRun`.

## Unverified items (explicitly NOT claimed)

- No runtime success is claimed for any chain; all verdicts rest on source-verified wiring, not execution.
- Fire-ignition callers, dedicated spill-release/containment state, and trailer/grain-path cleanout-record helpers marked MISSING were not verified and are recorded as findings, not behavior.
- Advisory projections, helper-only constants, and historical `prompt_results/` reports were not used as proof of current behavior.
