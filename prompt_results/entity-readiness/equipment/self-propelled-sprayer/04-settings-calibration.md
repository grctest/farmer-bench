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

`calibrate_equipment` resets the 180-day sprayer clock (`CALIBRATION_INTERVAL_DAYS.sprayer`); `applyCalibrationConsequences` at Night prices an overdue pass as `sprayerOverapplyPct` chemical waste plus `overlapWastePct` and posts crop_protection with a `SPRAYER_UNCALIBRATED` notice (`src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`). The waste posts cash/expense but was not shown to debit the applied product's inventory lot.

## Entity-specific checks

- Overdue calibration changes persisted outcomes (`planterSeedErrorPct`, `sprayerOverapplyPct`, `overlapWastePct`), not just a notice.
- A machine with no matching calibration kind is not priced by the calibration clock; that is a real coverage gap for implements outside the twelve kinds.

## Findings

- `SP-CAL-SCOPE` **Low** - Calibration clock covers only twelve machine kinds (Open)
- `SP-OVERAPPLY-INVENTORY` **Low** - Over-application waste posts cash but not product inventory (Historical, not re-probed)

Back to the [pack index](../README.md).
