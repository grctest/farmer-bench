# Stage 9: Observation and alerts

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

`get_automation_status` projects rules, effects, exchange and service state read-only, worn assets alert with `service_automation` as the enabling tool, and `automationAssetConditionAlerts` feeds observation (`src/farmbench/engine/automation-assets.ts#automationServiceObservation`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- `DC-WORNOUT-MAP` **Low** - Worn-out notice-code map points at buy_automation (Historical, not re-verified)

Back to the [pack index](../README.md).
