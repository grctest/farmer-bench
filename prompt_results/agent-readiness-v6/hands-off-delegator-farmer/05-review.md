# Stage 5 — Review

Scope: `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`
and `reinstruct_task` to close or recover the review loop. Verify terminal-task rejection,
manager-only review, instruction re-scoring, `coach_worker`/`warn_worker` bounds, rolling
performance updates, and distinct reliability/performance/delegation-quality metrics.

## Verdict for this stage (post-remediation)

**Implemented and verified.** The haul review path now enforces the foreman
`reviewThreshold` (LCF-06) and same-day delegation re-reviews supersede the prior verdict
(LCF-07), so telemetry agrees with the task review state.

### Pre-remediation snapshot (2026-12-29)

**Functional at source level**, with two telemetry gaps (LCF-06, LCF-07) that do not break
the task lifecycle itself. Runtime not re-probed.

## Evidence matrix

| Tool | Registry | Handler / engine | Guard | Persisted effect | Evidence |
|---|---|---|---|---|---|
| `verify_task` | `registry/delegation.ts:69` (order 113), available on hire | `verifyTask` (`delegation.ts:270`) | closed `ok|bad` enum; unknown task → `UNKNOWN_TASK`; terminal status (`done/verified/failed/refused`) → `TASK_NOT_REVIEWABLE` except failed-critical reopen; reviewer must be `canSupervise` and rested; only task manager or owner (`NOT_TASK_MANAGER`); foreman needs `autoVerify` and `taskReviewScore >= reviewThreshold` (ticket path) | task `status: verified`, `reviewState: reviewed_ok|reviewed_bad`, `reviewSource: 'manager'`; releases withheld pay; `recordVerificationOutcome(..., source:'delegation')` | source-verified |
| `report_task_blocker` | `:166` (order 116) | `reportTaskBlocker` (`delegation.ts:736`) | empty note → state unchanged → `UNKNOWN_TASK` from handler | appends to `task.blockers`, capped `MAX_TASK_MESSAGES = 8`, 200 chars | source-verified |
| `request_task_clarification` | `:193` (order 117) | `requestTaskClarification` (`:750`) | empty question → `VALIDATION_ERROR` | `task.clarification` + blocker note, 200 chars | source-verified |
| `refuse_task` | `:224` (order 118) | `refuseTask` (`:767`) | empty reason → `VALIDATION_ERROR` | `status: 'refused'`, `refusalReason`, blocker note | source-verified |
| `reinstruct_task` | `:251` (order 119) | `reinstructTask` (`:785`) | manager-only (`canSupervise`), not on done/verified/failed (`TASK_NOT_REINSTRUCTABLE`), only the task manager | re-scores via `scoreTaskInstruction`, appends `instructionAudits[]` (id from `nextAuditId`, seq-safe), clears `refusalReason`/`clarification`/`blockers`, sets `status: 'accepted'` | source-verified |
| `coach_worker` | `registry/labor-performance.ts:24` (order 49.51) | `coachWorker` (`worker-performance.ts:139`) | ≥1 completed task (`VALIDATION_ERROR` + `enablingTool: assign_task`); cap `MAX_COACHING_EVENTS = 4` → `RECORD_CAP_EXCEEDED`; +0.05 score | `workerSeams[].performanceScore`, `coachingCount` | source-verified |
| `warn_worker` | `:52` (order 49.52) | `warnWorker` (`:170`) | cap `MAX_WARNINGS = 6`; −0.10 score (clamped 0) | `performanceScore`, `warningCount` | source-verified |
| Rolling update | `advanceWorkerPerformanceNight` (`:270`) | runs nightly after delegation pass | once-per-task via `lastScoredTaskId` compared by numeric segment (`compareTaskIds`); haul reviews once via `lastScoredHaulId` | EWMA update of `performanceScore`, `tasksCompleted`, `reworkCount`, `incidentCount` | source-verified |
| Distinct metrics | `reliabilityScoreFor` (`task-assignments.ts:421`), `performanceScore` (0.85 neutral), `delegationQuality` (0.5 neutral) | three separate fields, never collapsed | — | — | source-verified |

## Review-loop cancellation and termination

- Terminal tasks rejected: `done`, `verified`, `failed`, `refused` all yield
  `TASK_NOT_REVIEWABLE` unless the task is `failed` **and** critical (owner or qualifying
  foreman may reopen).
- Manager-only review: `task.managerId !== reviewerId && reviewerId !== ORG_OWNER_ID` →
  `NOT_TASK_MANAGER`. The registry defaults `reviewerId` to the owner (explicit caller
  identity required to act as a foreman), so authority is not silently widened.
- Withheld pay: `failedReviewWithholdingCents` (`labor.ts:498`) prices a once-keyed set of
  just-failed tickets; any review outcome releases the matching escrow via
  `failedTaskWithholdingCents` (`:486`), bounded by the worker's current hold, and adds it
  to `wagesPayableCents`. `assertWithholdingReconciled` (`:454`) is called at the end of
  `verifyTask`.

## Gaps

- **LCF-06 (Medium):** the haul-review branch (used by `verify_task` against a `haul` work
  order id, `delegation.ts:270` early block) tests `autoVerify` only and never
  `reviewThreshold`, letting a foreman bypass their own review floor.
- **LCF-07 (Medium):** delegation outcomes all use `checkKind = 'calibration_check'`;
  `verificationKey(workOrderId=taskId, checkKind, year, day)` is the same for two reviews of
  the same task on the same day, and `recordVerificationOutcome` returns the prior state
  unchanged on a duplicate key. The task's `reviewState` updates but
  `extendedSystems.verification.outcomes` (and therefore
  `get_verification_status.delegatedReview`) keeps the first verdict.
- Reliability has no mutiating writer in the review path apart from seeded attendance in
  `planChore`; the prompt's "distinct metrics" expectation is met.

## Runtime status

Not re-probed.

