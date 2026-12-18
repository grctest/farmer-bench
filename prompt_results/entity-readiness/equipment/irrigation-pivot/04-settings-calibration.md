# Stage 4: Settings and calibration: best and worst

**Stage verdict: Partially functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment`, `configure_machine`, `inspect_pivot` registered once; irrigation kind admitted |
| Reachable | PASS | kind must be in `CALIBRATION_KINDS`; machine must exist; no freezing/laid-up calibration |
| Executed | PASS | handler stamps `calibrationDays[irrigation]` and accrues worker hours |
| Effective | PARTIAL | stale irrigation calibration lowers `field.pivotUniformityPct`; configured application rate is never consumed (PV-01) |
| Observable and recoverable | PASS | status publishes `calibrationDays`, next due day/year; stale notice names `calibrate_equipment` |
| Settled and durable | PASS | calibration stamp persists; no cash mint; worker pay accrues through labour path |
| Repeatable and economical | NOT VERIFIED | no fixed-seed calibration/over-application cycle executed |

## Complete trace

- **Public tool/action and schema.** `calibrate_equipment {kind:'irrigation', machineId, workerId?}`; `configure_machine {machineId, fieldId, applicationRateMmPerHour}`; `inspect_pivot {fieldId, uniformityPct?, service?}`. Schema via `schemaWithExtraArgs`/`fallbackArgKeysFor`; `kind` validated against `CALIBRATION_KINDS`.
- **Registration/availability.** `calibrateToolEntry` (order in `machineryToolEntries`), `configureMachineToolEntry`, `fieldWorkToolEntries`. Each once, phase `M/A/E` (inspect_pivot `*`). No pivot-specific availability predicate.
- **Handler.** `calibrateToolEntry` requires a valid kind, finds the machine, refuses a laid-up machine or freezing day, charges `CALIBRATION_WORKER_HOURS.irrigation = 1` through the labour/pay seam, stamps `calibrationDays[kind] = dayOrdinal(year,day)`, and returns `nextDueDay` from `CALIBRATION_INTERVAL_DAYS.irrigation = 180`. `configure_machine` validates/stamps `installedFieldId` and `applicationRateMmPerHour`.
- **Engine mutation/consequence.** `machinery-system.ts#applyCalibrationConsequences` (~1327–1355): for an `irrigate_run` order with `irrigate_field` effect and `calibrationOverdue('irrigation', ...)`, lowers `field.pivotUniformityPct` to `max(60, current-10)` and emits `IRRIGATION_UNCALIBRATED` naming recalibration. Lower uniformity reduces delivered depth through `pivotUniformityFactor` in `applyIrrigateCompletion`. `walkPivotInspection`/`inspect_pivot` and `servicePivot` (PIVOT_SERVICE_GAIN 8 points, 6,000¢) are the nozzle-uniformity authorities.
- **Scheduler/Night caller.** Calibration consequences run from the machinery system during the tick that completes an irrigation order; they are not advisory notices only.
- **Persisted state/invariants.** `machine.calibrationDays[kind]` safe-integer ordinal; `field.pivotUniformityPct` bounded 0–100 (`invariants-foundation.ts` ~127); `machine.applicationRateMmPerHour` bounded 0–100 (`invariants.ts` ~1498).
- **Observation/alert.** `get_machinery_status` publishes `calibrationDays`, `applicationRateMmPerHour`, `installedFieldId`; `get_water_status`/`w3-read-tools#irrigationWindowForField` publish stage windows and pivot factor; `IRRIGATION_UNCALIBRATED` notice names `calibrate_equipment`.
- **Ledger/NAV settlement.** No separate cash/repairs line for calibration; worker hours accrue pay through the labour path. Over-application is visible as `wastedWaterMm` on the `IrrigationEventState` and a clamped soil-water gain in `applyIrrigateCompletion` (~1905–1910), but only as a function of caller `mm`, not the configured rate.

## Entity-specific checks

- Best: calibration current (within 180 days), rate matched to ET deficit, correct field binding → full uniformity factor and delivered depth, no `IRRIGATION_UNCALIBRATED` debit.
- Worst: never-calibrated irrigation → `calibrationOverdue` true from day 1, uniformity drops to ≥60, delivered depth reduced; over-application from a large caller `mm` → `retainedMm` capped at `fieldCapacityMm` and `wastedWaterMm` recorded.
- `CALIBRATION_KINDS` contains `irrigation` at a 180-day interval; `calibrate_equipment(kind='irrigation')` is live — prior PV-CAL-SCOPE resolved (do not re-report).
- **PV-01:** `applicationRateMmPerHour` is written/displayed/bounded but has zero settlement consumer; a correct or stale configured rate has no effect on applied water. This is the dominant finding for this stage.

## Findings

- PV-01 (High) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
