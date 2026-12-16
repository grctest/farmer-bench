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

- The 365-day planter interval applies; `planterSeedErrorPct` moves the persisted stand.
- 2200 lb/ac seed-piece rate is honoured and no generic 0.955 corn final-stand factor is applied to potato.

## Findings

- `PP-CAL-DEBT` **Medium** - A new planter is calibration-overdue from day 0 (Open)
- `PP-ORDER-RATE` **Low** - Published order rate is the catalog ac/h, before condition scaling (Historical, not re-verified)

Back to the [pack index](../README.md).
