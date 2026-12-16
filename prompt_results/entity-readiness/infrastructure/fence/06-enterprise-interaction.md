# Stage 6: Interaction with the enterprise it serves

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

`fieldInfrastructureServiceFactor` persists a general field derate from failed ditch/culvert/lane/entrance assets, so service no longer depends only on tile drainage (`src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`).

## Entity-specific checks

- Theft consequence is live: `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor` multiply realized theft loss; this is not an open finding.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
