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

Structures open from `src/farmbench/engine/scenario.ts#STRUCTURES` into `src/farmbench/engine/state/storage-state.ts#StructureState`; `build_structure` prices new ones against the published spec table and refuses duplicate ids (`src/farmbench/tools/registry/structures.ts#structuresToolEntries`). Storage actions are `src/farmbench/tools/registry/storage.ts#storageToolEntries`.

## Entity-specific checks

- The hopper bin resolves at 1,000 bu, condition 70 and 800,000c resale as persisted values.
- `grain_bin` and `silo` are distinct infrastructure assets with due days 160 and 210, not aliases of the bin.

## Findings

- `GB-SILO-SEAM` **High** - The silo has no storage structure, only an infrastructure asset (Historical, not re-verified)

Back to the [pack index](../README.md).
