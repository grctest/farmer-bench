# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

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

Breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts, lien-blocked sale and rejected configure each return specific non-destructive codes with an enabling tool (`refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, `release_lien`) (`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`).

## Entity-specific checks

- A rejected call leaves state, hours, cash and inventory unchanged; batch rollback restores state and transcript together.
- Handler faults classify as HARNESS_ERROR while agent mistakes stay VALIDATION_ERROR.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
