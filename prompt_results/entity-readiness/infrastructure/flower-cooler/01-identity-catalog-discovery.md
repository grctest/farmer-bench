# Stage 1: Identity, catalog and discovery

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

`flower_cooler` is an `INFRASTRUCTURE_ASSET_KINDS` entry with a published inspection day and capital basis; `src/farmbench/engine/scenario.ts#flowerCoolerStructureTemplate` gives it a distinct structure/id space, and `StructureState` carries a bunch-capacity field rather than cwt/bu (`src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`).

## Entity-specific checks

- The template and the registered kind agree.
- Build/inspect actions are provider-visible through `infrastructureToolEntries`/`storageToolEntries`.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
