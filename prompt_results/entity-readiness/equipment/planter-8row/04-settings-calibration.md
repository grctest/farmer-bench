# Stage 4: Settings and calibration: best and worst

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`CALIBRATION_INTERVAL_DAYS.planter` is 365 days and a calibration takes 1 h; `applyCalibrationConsequences` prices an overdue planter as `planterSeedErrorPct` population error and `unevenEmergencePenaltyPct`, consumed by the planting completion path (`src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`; `src/farmbench/engine/calibration.ts#planterSeedErrorPct`).

## Entity-specific checks

- Overdue calibration changes persisted outcomes (`planterSeedErrorPct`, `sprayerOverapplyPct`, `overlapWastePct`), not just a notice.
- A machine with no matching calibration kind is not priced by the calibration clock; that is a real coverage gap for implements outside the twelve kinds.

## Findings

- `PL8-NEW-CAL-DEBT` **Medium** - A new planter is calibration-overdue from day 0 (Historical, not re-verified)

Back to the [pack index](../README.md).
