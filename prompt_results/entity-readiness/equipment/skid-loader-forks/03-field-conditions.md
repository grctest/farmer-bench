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

`applyMachineWear` computes `wearPoints = min(5, hours x wearFactor x 0.1 x weatherWearMultiplier)`; `weatherWearMultiplier` is 2.5 for mud (water fraction >= 0.85), 1.6 for frozen ground below 2 C, x1.5 when untrafficable ground is forced, and cold-season wear uses `COLD_WEAR_MULTIPLIER` 4 versus warm 0.5 (`src/farmbench/engine/machinery.ts#applyMachineWear`). `machineGrounded` stops work below `GROUNDED_CONDITION` 40 and `machineFuelBurnL` debits 5 L/h.

## Entity-specific checks

- Trafficability is a `soil.ts#isTrafficable` gate shared by work windows and dispatch.
- Wear and fuel uplifts are bounded multipliers on the same persisted machine record.
- Grounded or laid-up machines are excluded from binding.

## Findings

- `FRK-CONSTRUCT-GAIN` **Critical** - Construct condition gain is a flat 10 points, not priced by work performed (Historical, not re-verified)

Back to the [pack index](../README.md).
