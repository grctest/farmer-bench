# Stage 4: Holding temperature and relative humidity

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

`holdFlowers` writes the cooler setpoints and the owning structure onto the lot; caller temperature, humidity, grade and price arguments are ignored (`src/farmbench/tools/registry/storage.ts#holdFlowers`).

## Entity-specific checks

- Grain-bin moisture, silo heating and root-cellar humidity logic is not reused: a bunch cooler is driven by temperature/RH and nights held.

## Findings

- `FC2-FIXED-SETPOINTS` **Low** - Holding setpoints are engine-fixed with no correction action (Open)

Back to the [pack index](../README.md).
