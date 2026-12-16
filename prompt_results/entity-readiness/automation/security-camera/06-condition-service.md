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

- A rule-bound camera wears one point per executed Night and stops being returned by `assetForRule` when worn out; service is at most 30,000c.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
