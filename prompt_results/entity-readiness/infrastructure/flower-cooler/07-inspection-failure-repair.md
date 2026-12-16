# Stage 7: Inspection, failure, repair and weather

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

`inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset` and `clearLinkedStorageFailure` run on live ticks; `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach the cooler through live callers; a failed cooler blocks work and spoils bunches faster (`src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`).

## Entity-specific checks

- Repair is non-destructive on rejection and clears damage only at full condition.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
