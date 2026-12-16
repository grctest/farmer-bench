# Stage 8: Observation and alerts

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

`get_enterprise_status` and the energy settlement readouts publish capacity, condition, due day and meter state; `creditStandalonePowerSurplus` is labelled advisory because it has no posting caller (`src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`).

## Entity-specific checks

- `digesterNavDeltaCents` is priced once and not double counted with power or environmental-quality buckets.

## Findings

- `BG-DEADLINE-STATUS` **Low** - Settlement deadline and status items are thin (Historical, not re-verified)

Back to the [pack index](../README.md).
