# Stage 4: Settings and calibration: best and worst

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe. (Upgraded from the prior "Partially functional" because current source gives the tractor and its paired implements live calibration consequences.)

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` and `configure_machine` registered once, provider-visible with declared aliases. |
| Reachable | PASS | `calibrationKindsForMachine` maps `tractor → tyres`; freezes/lay-up and operator gates are explicit refusals with enabling tools. |
| Executed | PASS | `calibrate_equipment` stamps the per-kind clock; `applyCalibrationConsequences` and `regimeFuelUplift` run at Night. |
| Effective | PASS | Overdue tyres raise fuel 8%; overdue planter/sprayer change persisted stand/lot outcomes. |
| Observable and recoverable | PASS | `CALIBRATION_NOT_APPLICABLE`, `MACHINE_LAID_UP`, `FROZEN_GROUND` with `calibrate_equipment` hint; `calibrationDays` in status. |
| Settled and durable | PASS | Calibration stamp and worker-hour accrual persist; single condition/resale write. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Public tool / schema.** `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`, order 69) requires `kind` from `CALIBRATION_KINDS` (planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher), optional `workerId`/`worker_id`/`operatorId`, `dry_run`. `configure_machine` accepts `ballastKg`/`ballast_kg`, `tyrePressureKpa`/`tyre_pressure_kpa`, `implementWeightKg`, `options`.
- **Registration / availability.** Both provider-visible; no hidden prerequisite.
- **Handler.** `calibrate_equipment` refuses unknown/non-applicable kinds (`CALIBRATION_NOT_APPLICABLE`), laid-up (`MACHINE_LAID_UP`), or freezing ground (`FROZEN_GROUND`), charges worker hours through the labour path, and stamps `machine.calibrationDays[kind] = current ordinal` (`CALIBRATION_WORKER_HOURS`, `CALIBRATION_INTERVAL_DAYS`).
- **Engine mutation / Night caller.** `machinery-system.ts#regimeFuelUplift` (lines 988–997) uses `calibrationFuelUpliftPct` with `tyresOverdue = calibrationOverdue('tyres', ...)` and stamps persisted `calibrationDays`. `applyCalibrationConsequences` (lines 1215+) posts sprayer over-application waste to the ledger, reduces `field.pivotUniformityPct` for overdue irrigation, and emits planter/spreader notices with named enabling tools.
- **Paired implement consequence.** `crop-completion.ts#applyCropWorkOrderCompletion` (lines 906–959) resolves the bound attachment/implement, computes `planterSeedErrorPct(calibrationOverdue('planter', ...))` and `unevenEmergencePenaltyPct(errorPct)`, and multiplies persisted stand population by `(1 - seedErrorPct)` and seed quality by `(1 - emergencePenalty)`. `overlapWastePct` is applied in the spray waste posting.
- **Settings.** `configure_machine` stamps `ballastKg` and `tyrePressureKpa` on `machine.configure`; `machinery.ts#machineWeightFuelUpliftPct` charges ballast/implement weight to burn; `soil-grading.ts` prices `tyrePressureKpa` into compaction; factory option `wheel_ballast_package` stamps weight.
- **Persisted state / invariants.** Calibration stamps and configure seam validated in `state/invariants-foundation.ts` (finite/non-negative ballast, tyre pressure); `state/invariants.ts#assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` publishes `calibrationDays`, `configure`, `installedOptions`; alerts `PLANTER_UNCALIBRATED`, `SPRAYER_UNCALIBRATED`, `FROZEN_GROUND` include enabling tools.
- **Exact symbols.** `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`, `#planterSeedErrorPct`, `#overlapWastePct`, `#unevenEmergencePenaltyPct`, `#tyreFuelUpliftPct`, `#calibrationFuelUpliftPct`; `machinery-logistics.ts#calibrateToolEntry`, `calibrationKindsForMachine`; `machinery-system.ts#applyCalibrationConsequences`, `regimeFuelUplift`; `crop-completion.ts#applyCropWorkOrderCompletion`; `machinery-configure.ts#configureMachineToolEntry`.

## Entity-specific checks

- The bare tractor maps to `tyres` (365-day interval); an overdue tyre calibration causes an 8% fuel uplift — source-verified.
- Correct ballast (`ballastKg`) and tyre pressure (`tyrePressureKpa`) are persisted settings with fuel/compaction consequences — source-verified.
- Overdue paired implements change persisted outcomes (stand population/quality, spray waste), not just notices — source-verified.
- Configure records the chosen implement id rather than trusting a caller label (`resolveFleetBinding` → stamped `attachmentId`) — source-verified.
- Bare-tractor "stale calibration" worst case is bounded to fuel/compaction; the graded-job population error requires a paired planter — disclosed scope, not a defect.

## Resolved since prior audit

`RT3-CAL-SCOPE` ("bare tractor has no calibration consequence") is resolved: tractor → `tyres` with fuel uplift, plus ballast/tyre-pressure consequences and paired-implement outcome changes. See `findings-and-fixes.md#Resolved-since-prior-audit`.

## Findings

- No open stage-specific finding.

Back to the [pack index](README.md).
