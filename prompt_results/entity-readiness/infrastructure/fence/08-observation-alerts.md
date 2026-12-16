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

`observe-views.ts` honours `notice.enablingTool` and the asset watch publishes bounded rows and paused-order ids (`src/farmbench/engine/observe-views.ts#projectAssetWatch`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- `FN-STATUS-FIELD-PARITY` **Low** - Observation asset rows carry fewer fields than get_infrastructure_status (Open)

Back to the [pack index](../README.md).
