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

`auto_feeder` is one catalogued automation asset kind in `AUTOMATION_ASSET_PROFILES` with capital, maintenance, power and residual-labour bands (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`). `get_automation_status` publishes rule assets, effects and exchange capabilities from the same profiles.

## Entity-specific checks

- Profile: 2,500,000c capital, 180,000c/yr maintenance, 3 kW, 1.5 h/day saved, 0.5 h/day still required, 40-head minimum (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`).
- `MAX_AUTOMATION_ASSETS` caps the fleet at 20 and `scaleFor` counts head/acres from persisted state.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
