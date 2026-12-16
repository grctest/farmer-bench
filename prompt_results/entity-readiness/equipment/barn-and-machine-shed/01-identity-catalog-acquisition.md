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

Both structures open from `src/farmbench/engine/scenario.ts#STRUCTURES` into `StructureState`; `build_structure` prices replacements and refuses duplicate ids, `repair_structure` and `sell_structure` are adjacent machinery/operations entries (`src/farmbench/tools/registry/structures.ts#structuresToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`).

## Entity-specific checks

- The two ids are distinct persisted assets with their own footprints, conditions and resale figures.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
