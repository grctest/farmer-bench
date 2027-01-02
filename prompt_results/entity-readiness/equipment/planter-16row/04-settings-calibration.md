# 04 — Settings and calibration (best and worst)

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | includes the `planter` kind | source-verified |
| Interval | `CALIBRATION_INTERVAL_DAYS` | `planter: 365` days | source-verified |
| Worker time | `CALIBRATION_WORKER_HOURS` | `planter: 1` hour; accrues as labour pay (`calibrate_equipment`) | source-verified |
| Overdue state | `calibrationOverdue` | missing stamp counts as overdue | source-verified |
| Error math | `planterSeedErrorPct(bool)`, `unevenEmergencePenaltyPct` | `UNCALIBRATED_SEED_ERROR_PCT = 0.12`; emergence penalty = `min(1, error²)` | source-verified |
| Consequence emit | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | planter branch emits `PLANTER_UNCALIBRATED` and a 12% population error | source-verified |
| Consumer | `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts`) | reads the bound planter's calibration stamp; thins population by `(1 − seedErrorPct)`, seeds quality by `(1 − emergencePenalty)`; `precision_seed_meter` adds a `1.03` establishment factor | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` + `observe-alerts.ts` | `PLANTER_UNCALIBRATED` alert maps to `calibrate_equipment` | source-verified |
| Calibrate tool | `calibrate_equipment` | rejects `CALIBRATION_NOT_APPLICABLE`, `MACHINE_LAID_UP`, `FROZEN_GROUND`; stamps `calibrationDays[kind]` | source-verified |

## Trace

A planting completion reads `calibrationSource` (the bound planter) and its
`calibrationDays.planter`. If overdue → `applyCalibrationConsequences` sets a
12% population error → `applyPlantCompletion` persists the reduced
`populationFactor` and `seedQuality` on the field's `cropStand`; the
`PLANTER_UNCALIBRATED` alert points the agent to `calibrate_equipment`. A freshly
calibrated planter (`calibrationDays` stamped today) yields the correct
population. The 1 h calibration cost accrues once per call.

## Findings tied to this stage

- **F-P16-02** (Medium) — a **leased** planter is created without
  `calibrationDays` (`lease_machine`, `tools/registry/machinery.ts:1984-2045`),
  while `buy_machine` stamps it (`deliveredCalibrationDays`, line 1290). Because
  `calibrationOverdue` treats a missing stamp as overdue, a leased planter emits
  `PLANTER_UNCALIBRATED` and thins the first stands until the agent pays 1 h to
  calibrate it. This contradicts the "freshly calibrated planter gives the
  correct population" intent for the lease path.
- **F-P16-09** (Low) — `calibrate_equipment` has no once-per-interval guard:
  repeated same-day calls re-stamp and re-charge 1 h each.

## Verdict rationale

The 365-day/1 h calibration, its overdue state and its population/emergence
consumers are all wired. A leased planter's day-0 overdue state is a concrete
defect, so the stage is "partially functional" rather than fully.

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
