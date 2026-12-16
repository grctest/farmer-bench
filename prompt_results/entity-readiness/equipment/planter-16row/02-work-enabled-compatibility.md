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

A `plant` order binds the 16-row planter to a tractor of at least 150 hp (`required_power_hp`), an operator and seed; `checkMachineConfigure` refuses an underpowered unit with `IMPLEMENT_INCOMPATIBLE`, and attach switching costs 0.5 h at 8 kph.

## Entity-specific checks

- The 12.2 m width and 9 ac/h capacity govern acres per day.
- No shadow `plant` registration exists.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
