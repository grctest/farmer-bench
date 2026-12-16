# Stage 4: Ranking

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

`haulDistanceKm` and `rankHaulDestinations` rank destinations, but a receiver with no market-channel row (the feed mill) cannot appear in `get_elevator_matrix` even though booking accepts it (`src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- `FM-NO-MATRIX-ROW` **Medium** - feed_mill has no market channel row, so get_elevator_matrix cannot rank it (Open)

Back to the [pack index](../README.md).
