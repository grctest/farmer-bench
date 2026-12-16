# Stage 1: Identity and profile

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

`generator_auto_transfer` is one catalogued automation asset kind in `AUTOMATION_ASSET_PROFILES` with capital, maintenance, power and residual-labour bands (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`). `get_automation_status` publishes rule assets, effects and exchange capabilities from the same profiles.

## Entity-specific checks

- Profile: 2,800,000c capital, 160,000c/yr, 0 kW load, 0.1 h/day still required, minimum scale 0 (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`).

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
