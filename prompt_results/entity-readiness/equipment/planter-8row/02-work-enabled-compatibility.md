# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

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

A `plant` order binds the planter to a tractor whose catalog `power_hp` must be at least the implement's `required_power_hp` 75 (`checkMachineConfigure`); attach switching costs `ATTACH_SWITCH_HOURS` 0.5 h at `SWITCH_TRAVEL_KMH` 8 kph. Seed is debited at dispatch and a shortage leaves the order queued with `order_input` as the recovery action (`src/farmbench/engine/scheduler/index.ts#runScheduler`).

## Entity-specific checks

- An underpowered tractor is refused with `IMPLEMENT_INCOMPATIBLE`.
- No second shadow `plant` registration exists; `findTool` throws on a duplicate at construction.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
