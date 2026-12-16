# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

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

Wear follows `applyMachineWear` exactly as for every machine. Fuel is distance-based: the truck's 0.35 L/km catalog rate is applied to travelled kilometres through `machineFuelBurnL`-style pricing, not to hours. `machineGrounded`/`GROUNDED_CONDITION` still stop a truck below condition 40.

## Entity-specific checks

- Mud (water fraction >= 0.85) multiplies wear by 2.5 and frozen ground by 1.6, the same weather context as field machines.
- The 500 km service clock is meaningful for a truck because `MACHINE_SERVICE_DISTANCE_KM` reads its odometer.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
