# 04 — Settings and calibration

## Scope

Best: correct application rate matched to ET deficit/field capacity with calibration inside its interval. Worst: over-application saturating the root zone, or stale calibration. Verify `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`, and `configure_machine` recording the field and rate. Check an over-application is visible as wasted water or cost.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` includes `'irrigation'`; `CALIBRATION_INTERVAL_DAYS.irrigation = 180`; `CALIBRATION_WORKER_HOURS.irrigation = 1` | source-verified |
| Applicability | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`: `irrigation_pivot → ['irrigation']` (byId) and `irrigation → ['irrigation']` (byKind); a non-applicable kind returns `CALIBRATION_NOT_APPLICABLE` | source-verified |
| Calibrate handler | `calibrate_equipment` (order 69, phase `M/A/E`): rejects laid-up (`MACHINE_LAID_UP`) and freezing (`FROZEN_GROUND`); stamps `calibrationDays[kind] = dayOrdinal`; consumes 1 worker-hour through the labour/owner path; returns `nextDueOrdinal` | source-verified |
| Configure record | `configure_machine`: stamps `installedFieldId` (validated against `state.fields`) and `applicationRateMmPerHour ∈ [0,100]`; refuses unknown field / invalid rate; persists into `machine.configure` | source-verified |
| Overdue computation | `src/farmbench/engine/calibration.ts#calibrationOverdue(kind, lastCalibratedDay, currentOrdinal)`; `get_machinery_status` projects `dueDay`, `overdueDays`, `overdueKinds` per kind | source-verified |
| Stale calibration consequence | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`: after an `irrigate_run` with overdue `irrigation`, lowers `field.pivotUniformityPct` by 10 (floor 60) and emits `IRRIGATION_UNCALIBRATED` naming `recalibrate_equipment` | source-verified |
| Uniformity effect | `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`: `<85%` reduces factor (floor 0.5), `<70%` clogged; applied to `deliveryFactor` in `applyIrrigateCompletion` | source-verified |
| Over-application visibility | `applyIrrigateCompletion`: `retainedMm` capped at field capacity; `wastedWaterMm` recorded on `IrrigationEventState`; permit usage and electricity charged on the full `appliedMm` | source-verified |
| Caller-controlled rate | `irrigate_field` takes `mm` (depth, not rate); `uniformityPct` is only a fallback when no persisted `pivotUniformityPct` exists (`resolveIrrigationAuthority` prefers persisted), and defaults to factor 1 when absent — no inflation beyond default | source-verified |
| Observation / alert | `get_machinery_status` publishes calibration rows; field water observation publishes uniformity; `IRRIGATION_UNCALIBRATED` notice | source-verified |
| Invariants | `invariants-foundation.ts` validates `pivotUniformityPct ∈ [0,100]`; `assertMachineInstallSeam` validates `applicationRateMmPerHour >= 0` and finite | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `calibrate_equipment`, `configure_machine`; `irrigation` is an admitted calibration kind |
| Reachable | Pass — kind admitted and applicable; frozen/laid-up gates are honest refusals |
| Executed | Pass — stamps the calibration ordinal and worker hours |
| Effective | Pass — an overdue pivot loses uniformity at Night after its pass; a calibrated pivot resets the clock |
| Observable / recoverable | Pass — `IRRIGATION_UNCALIBRATED` names the enabling tool; status shows `overdueKinds` and `dueDay` |
| Settled / durable | Pass — calibration stamp persists in `machine.calibrationDays`; uniformity persists on the field |
| Repeatable | Pass — recalibration resets the 180-day clock; the stale path is bounded (×10 per pass, floor 60) |

## Notes

- `configure_machine` records an application rate but `irrigate_field` does not consume `applicationRateMmPerHour` in settlement — the order's `mm` is the delivered depth. The rate is informational/planning state, validated and persisted; not a settlement input. (Low: documentation should state this.)
- The prompt's "over-application saturates the root zone" is represented as refusal at field capacity plus `wastedWaterMm` on the event, not a penalty deduction.

## Stage outcome

**Fully functional (technical)** — calibration is live, applicable to the pivot, and consequential.

**Evidence class:** source-verified. **Runtime:** not probed.
