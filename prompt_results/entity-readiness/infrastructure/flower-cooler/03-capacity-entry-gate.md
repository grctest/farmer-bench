# Stage 3: Capacity in bunches and the entry gate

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

`flowerCoolerCapacityGate` counts bunches and refuses an over-capacity deposit with `COOLER_FULL` and capacity detail; `flowerCoolingGate` refuses holding with `COOLING_REQUIRED` when no serviceable cooler exists, recommending `build_structure` or `repair_structure` (`src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`).

## Entity-specific checks

- A partial fill accepts only the remaining capacity.
- A caller cannot forge a bunch quantity.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
