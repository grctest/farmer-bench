# Stage 6: Wear, service and breakdown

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

`machineHoursUntilService` triggers at `MACHINE_SERVICE_INTERVAL_HOURS` 100 or `MACHINE_SERVICE_DISTANCE_KM` 500; `machineMaintenanceCostCents` takes the condition-gain repair quote floored at the NAV restored; `breakdownHazard = min(0.25, 0.01 + 0.15 x ((100-condition)/100) x min(1, hours/10))` with `machineBreakdownProbability` capped at 0.6 under neglect/cold (`src/farmbench/engine/machinery.ts#breakdownHazard`).

## Entity-specific checks

- A controller fault removes the affected control and drives the climate off target instead of still reporting ideal conditions.

## Findings

- `GH2-DISEASE-TERM` **Medium** - Degree-hour disease term differs from the published status factor (Historical, not re-verified)

Back to the [pack index](../README.md).
