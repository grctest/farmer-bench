# Stage 04 - Settings and calibration

**Stage question:** Is calibration due every 365 days and 1 h; do `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` make overdue real; does an overdue planter produce `planterSeedErrorPct`, `unevenEmergencePenaltyPct` and `PLANTER_UNCALIBRATED` consumed by stand creation; does a fresh planter plant the correct population and is the 1 h cost posted once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Planter routine 365 d | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (line 87) | source-verified | Confirmed |
| 1 worker hour | `src/farmbench/engine/calibration.ts#CALIBRATION_WORKER_HOURS` (line 69) | source-verified | Confirmed |
| Population error 12% | `src/farmbench/engine/calibration.ts#planterSeedErrorPct`, `#UNCALIBRATED_SEED_ERROR_PCT` (lines 280, 335-337) | source-verified | Confirmed |
| Emergence penalty = error^2 | `src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct` (lines 205-210) | source-verified | Confirmed |
| Consumed by stand creation | `src/farmbench/engine/crop-completion.ts` lines 909-941 | source-verified | Confirmed |
| `PLANTER_UNCALIBRATED` notice | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (lines 1264-1277) | source-verified | Confirmed |
| Starting planter has no stamp -> overdue | `src/farmbench/engine/scenario.ts` lines 590-618; `calibrationOverdue` (lines 304-332) | source-verified | Gap |
| No once-per-interval guard on recalibration | `src/farmbench/tools/registry/machinery-logistics.ts` calibrate handler (lines 271-305) | source-verified | Gap |

## Trace

`calibrate_equipment {machineId, kind:'planter'}` -> stamp `calibrationDays.planter` -> worker pay. Plant completion -> `calibrationSource` = attachment/stamped implement/planter -> `calibrationOverdue('planter', stamp, now)` -> `planterSeedErrorPct` -> population factor `(1 - seedErrorPct)` and `seedQuality * (1 - emergencePenalty)`.

## Source-verified specifics and gaps

- The overdue penalty is real and reaches the persisted stand, not only a notice (source-verified).
- A starting-fleet planter has no stamp, so it is overdue on day 0 until calibrated (P8-01).
- Repeated calibration is not blocked when current; each call consumes worker pay (Low).
- Enhancement pass: once any calibration stamp exists, `applyCalibrationConsequences` also runs the unconditional tyre check (`machinery-system.ts:1401-1411`), but `calibrationKindsForMachine` maps a planter to `['planter']` only, so the emitted `TYRES_UNCALIBRATED` cannot be cleared (`CALIBRATION_NOT_APPLICABLE`, `machinery-logistics.ts:149-163`) (NEW-02; source-verified).
