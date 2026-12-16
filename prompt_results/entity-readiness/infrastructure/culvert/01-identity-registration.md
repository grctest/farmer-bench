# Stage 1: Identity, registration and discovery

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

The asset is one `INFRASTRUCTURE_ASSET_KINDS` entry with a published inspection due day and a registration cost from `infrastructureRegistrationCostCents`; registration records `conditionPct: 100` so cash and NAV start symmetric (`src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`; `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents`).

## Entity-specific checks

- `infrastructureDueDay('culvert')` is 120; registration records condition 100 and a unique id, bounded to at most 100 assets.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
