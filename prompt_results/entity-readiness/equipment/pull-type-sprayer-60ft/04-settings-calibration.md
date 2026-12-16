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

`CALIBRATION_INTERVAL_DAYS.sprayer` is 180 days. `applyCalibrationConsequences` prices an overdue unit as `sprayerOverapplyPct` and `overlapWastePct`, posts the crop_protection waste and emits `SPRAYER_UNCALIBRATED`; the over-application consumes persisted chemical for the self-propelled path according to the prompt notes.

## Entity-specific checks

- Drift is decided by `sprayDriftDecision` from wind and buffer state, not a caller flag.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
