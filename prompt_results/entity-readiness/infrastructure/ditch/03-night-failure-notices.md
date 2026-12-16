# Stage 3: Night failure and notices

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

`advanceInfrastructureNight` rolls seeded failures from the run seed and emits kind-specific notices with the asset ids; `lastDueNoticeYearIndex` suppresses repeat due notices (`src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`).

## Entity-specific checks

- Night risk is `min(0.9, ((100-condition)/100) x 0.2 + overdueDays x 0.002)` for uninspected overdue assets, with `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE` notices.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
