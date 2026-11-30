# Stage 5: review (hands-off delegator, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `coach_worker`, `warn_worker` | labor/delegation registries | M/A/E | source-verified |
| Executed | `verifyTask`, `reinstructTask` | `engine/delegation.ts` | terminal-task guard, manager-only review, instruction re-scoring | source-verified |
| Effective | `gradeTaskWork`, `reliabilityScoreFor` | `engine/task-assignments.ts` | rolling performance, distinct reliability/performance/delegation-quality metrics | source-verified |
| Effective | `failedReviewWithholdingCents` | `engine/labor.ts` | withheld pay on failed review | source-verified |
| Recoverable (gap) | `verificationProfile` | `runner/conduct.ts:318-337,422,492` | conduct-only; rankability reads `extendedSystems.verification` | D-01 |

## Trace

The five review/recovery tools close the task loop with terminal-state rejection, manager-only review, instruction re-scoring, bounded coaching/warning, rolling performance updates and failed-review pay withholding; message/record retention is bounded. But `verifyTask` outcomes surface only through `deriveConductProfile`/`verificationProfile` (`conduct.ts:326-337`), while `verificationRankabilityConsequence` (`rankability.ts:37-49`) reads `extendedSystems.verification` produced solely by behind-the-machine checks. Blind trust therefore has no ranking guardrail (D-01).

Finding link: [D-01](../findings-and-fixes.md#d-01--delegated-task-review-outcomes-never-feed-rankability-verification-telemetry).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
