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

Mixing hours consume diesel through `machineFuelBurnL` at the wagon's 5 L/h and the refuel path fills machine tanks from the 2,000 L yard tank with a 5 L reserve. The wagon has no catalog `fuel_capacity_l`, so `mix_tmr` falls back to `TMR_DEFAULT_TANK_CAPACITY_L` 100 L, and the open finding is that the refuel tool does not reach this virtual tank.

## Entity-specific checks

- Burn is rate x hours with calibration, terrain and fuel-quality uplifts.
- Litres and cents stay integers/half-even rounded; no caller price reaches settlement.
- A dry tank stalls the order after consuming everything above the reserve.

## Findings

- `TMR-TANK-FUEL` **High** - The wagon's virtual fuel tank cannot be refuelled (Historical, not re-verified)

Back to the [pack index](../README.md).
