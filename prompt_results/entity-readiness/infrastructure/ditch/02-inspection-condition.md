# Stage 2: Inspection and condition decay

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

Condition decays and inspections fall due on the published day through `infrastructureDueDay`; the unified asset watch projects persisted rows (`src/farmbench/engine/observe-views.ts#projectAssetWatch`).

## Entity-specific checks

- Inspection risk is `min(0.95, ((100-condition)/100) x 0.3 + overdue x 0.002)` on the seeded `machinery` stream `infrastructure:<id>`; a failed draw sets failed/failedYearIndex/failedDay and applies `max(0, conditionPct - 15)`.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
