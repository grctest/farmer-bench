# Stage 6: Condition decay and service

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

Each executed Night wears the asset one point through `useAutomationAsset` (once per asset per Night however many rules use it); a worn-out asset stops executing until `serviceAutomationAsset` restores it, and `AUTOMATION_SERVICE_DUE_CONDITION_PCT` 10 is the worn threshold (`src/farmbench/engine/automation-assets.ts#useAutomationAsset`).

## Entity-specific checks

- `useAutomationAsset` decrements condition by 1 per executed Night, `AUTOMATION_SERVICE_DUE_CONDITION_PCT` 10 drives the alert, and service restores to 100 at 180,000c.

## Findings

- `AF-SERVICE-REBILL` **Medium** - Wear-cycle service can be re-billed (Historical, not re-verified)

Back to the [pack index](../README.md).
