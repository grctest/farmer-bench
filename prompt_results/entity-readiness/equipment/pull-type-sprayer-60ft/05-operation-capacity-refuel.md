# Stage 5: Operation, capacity, buffers and refuelling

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

The 18.3 m boom and 7 ac/h govern acres, chemical volume and operator-hours. As a tractor-fed implement it has no onboard fuel regime: diesel is charged to the tractor, never minted as implement fuel.

## Entity-specific checks

- Burn is rate x hours with calibration, terrain and fuel-quality uplifts.
- Litres and cents stay integers/half-even rounded; no caller price reaches settlement.
- A dry tank stalls the order after consuming everything above the reserve.

## Findings

- `SP16-BUFFER` **Medium** - No chemical/water tank buffer on the pull-type sprayer (Historical, not re-verified)

Back to the [pack index](../README.md).
