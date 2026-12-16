# Stage 7: Power and load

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

`automationLoadKw` sums installed load and `automationLoadWithinBackup` bounds it against generator capacity; `powerAvailable` requires grid supply or an automatic-transfer generator with fuel, and an outage pauses automation through `pausedAutomationAssetsForState` (`src/farmbench/engine/automation-assets.ts#automationLoadKw`; `src/farmbench/engine/power-system.ts#powerAvailable`).

## Entity-specific checks

- `report_grid_outage` is the agent response, and a failed or fuelless generator returns `power_unavailable` rather than silently powering the farm.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
