# Stage 5: Consequence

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

Changed soil water reaches `isTrafficable` and work windows, and the yield path reads the same soil moisture. Drainage service also carries `fieldInfrastructureServiceFactor`.

## Entity-specific checks

- A retained (wetter) field is less trafficable, a drained one more.

## Findings

- `CD-NO-COMPARISON` **Medium** - No fixed-seed controlled-vs-free comparison (Open)

Back to the [pack index](../README.md).
