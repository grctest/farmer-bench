# Stage 3: Free capacity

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

`receivingCapacityBu` gives the per-destination band and `remainingReceivingBu` the free amount; the remaining figure was reported as omitting rival occupancy (`src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- `FM-RIVAL-OCCUPANCY` **Medium** - remainingReceivingBu omits rival occupancy (Open)

Back to the [pack index](../README.md).
