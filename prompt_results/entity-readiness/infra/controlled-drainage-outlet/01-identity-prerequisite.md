# Stage 1: Identity and prerequisite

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

`setDrainageOutlet` and `setDrainageBlocked` reach `src/farmbench/engine/water-operations.ts#setDrainageOutlet` and `#setOutletBlocked` through `manage_water_ops`; a caller-supplied field id must resolve to a real field and the coefficient comes from persisted tile state, not the caller (`src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`).

## Entity-specific checks

- A blocked action without a tile system fails cleanly.
- A caller cannot supply a coefficient.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
