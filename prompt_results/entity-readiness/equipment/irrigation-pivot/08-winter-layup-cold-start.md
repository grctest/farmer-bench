# Stage 8: Winter lay-up and cold start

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

`lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` 8,500 and `createMachinerySystem` applies lay-up at Night; `coldStartFailureRisk` returns `COLD_START_UPSET_PCT` 0.25 for summer diesel in a freeze and `machineColdExposureLossPct` charges up to 8% condition loss per exposed night (`src/farmbench/engine/machinery-system.ts#applyMachineLayUp`; `src/farmbench/engine/machinery.ts#coldStartFailureRisk`).

## Entity-specific checks

- Winterisation before day 280 costs 6,000c while a freeze burst costs 65,000c and 21 lost irrigation days, so the priced close-out stays cheaper.
- A missed deadline is observable through `winterisationStatus` and the burst notice before it settles.

## Findings

- `PV-WINTER-FEE` **Medium** - Winterisation posts a lay-up fee without a delivered machine binding (Historical, not re-verified)

Back to the [pack index](../README.md).
