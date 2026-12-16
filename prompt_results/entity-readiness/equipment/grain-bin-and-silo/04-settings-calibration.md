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

`calibrate_equipment` resets the per-kind clock in `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` (sprayer 180 days, planter/tyres/combine 365) and `applyCalibrationConsequences` prices an overdue unit at Night (`src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`). `configure_machine` persists the chosen attachment/header (`src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`).

## Entity-specific checks

- Prep costs 2,500c and two owner hours and stays fresh 180 days (`BIN_PREP_FRESH_DAYS`); multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped are consumed at Night by `binPrepSpoilageMultiplier`.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
