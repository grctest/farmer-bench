# Stage 4: Night execution and the advisory trap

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

`runNightAutomations` runs after the scheduler pass: a non-irrigation rule executes only when a serviced, powered asset is bound, otherwise recording `no_execution_seam`, `power_unavailable` or `no_enabled_rule` (`src/farmbench/engine/automation.ts#runNightAutomations`). An unbound asset never executes, so a rule notice alone is not a loop.

## Entity-specific checks

- A rule with no serviced, powered asset records `no_execution_seam`/`power_unavailable`/`no_enabled_rule` and changes no state; an advisory rule is not counted as a loop.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
