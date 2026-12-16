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

`COMBINE_SETTING_WINDOWS` bounds concave 4-20 mm, fan 600-1,200 rpm and ground speed; `combineRotorLossPct` adds 1 point per out-of-window setting and 1.5 per kph over 8 (cap 12%), `crackedGrainDockPct` is capped at 4%, and `applyCombineLoss` writes graded lot value at settlement (`src/farmbench/engine/machinery-system.ts#applyCombineLoss`).

## Entity-specific checks

- Overdue calibration changes persisted outcomes (`planterSeedErrorPct`, `sprayerOverapplyPct`, `overlapWastePct`), not just a notice.
- A machine with no matching calibration kind is not priced by the calibration clock; that is a real coverage gap for implements outside the twelve kinds.

## Findings

- `C7-CAL-SCOPE` **Low** - Calibration clock covers only twelve machine kinds (Open)

Back to the [pack index](../README.md).
