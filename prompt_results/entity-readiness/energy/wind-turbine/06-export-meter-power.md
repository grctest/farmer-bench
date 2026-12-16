# Stage 6: Export meter and power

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

`settlePowerExport` requires a live grid (not merely a usable generator), refuses with `GRID_DOWN`, and is once-keyed on the meter credit sequence; export metering survives outages through `reportGridOutage` (`src/farmbench/engine/power-system.ts#settlePowerExport`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- `WI-EXPORT-PROMPT` **Medium** - The export meter can stand as a receivable with no settlement prompt (Historical, not re-verified)

Back to the [pack index](../README.md).
