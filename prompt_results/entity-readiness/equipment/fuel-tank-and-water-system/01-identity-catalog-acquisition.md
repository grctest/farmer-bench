# Stage 1: Identity, catalog and acquisition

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

Both utilities are opening structures (`src/farmbench/engine/scenario.ts#STRUCTURES`) with their own `StructureState` rows; fuel actions are `refuel` and `scheduleFuelDelivery` (`src/farmbench/tools/registry/machinery-logistics.ts`), water actions are `manage_water_ops` (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`).

## Entity-specific checks

- The two are distinct persisted assets, not aliases of one generic utility.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
