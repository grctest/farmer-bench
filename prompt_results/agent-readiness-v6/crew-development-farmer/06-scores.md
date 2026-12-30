# 06 — Scores

**Verdict: Fully functional (source-verified; runtime not re-probed).** The three signals — rolling work quality, attendance reliability, review discipline — stay separate, are persisted on the worker seam, and all reach Night settlement, observation and the conduct profile.

## Public surface traced

| Tool / engine symbol | Role |
|---|---|
| `get_worker_performance` (`*`, read-only) | worker score/tier, morale band, resignation risk, tasks/coaching/warnings/rework/incidents, reliability, `delegationQuality`, `reviewThreshold`, `autoVerify`, `failedReviewTaskIds`, `reviewWithheldCents`, advisory `injuryRiskPct` |
| `coach_worker` (`M/A/E`) | `coachWorker` — +0.05 per session, needs ≥1 completed task, cap `MAX_COACHING_EVENTS` 4 |
| `warn_worker` (`M/A/E`) | `warnWorker` — −0.10 per warning, cap `MAX_WARNINGS` 6 |
| `set_autonomy_policy` (`M/A/E`) | `setAutonomyPolicy` — foreman-only `reviewThreshold ∈ [0,1]` + `autoVerify` flag |
| `verify_task` (`M/A/E`) | `verifyTask` — owner or authorised foreman; outcome `ok`/`bad`; sole writer of the review flag |
| `advanceWorkerPerformanceNight` | EWMA fold (weight 0.2) of finished tasks once via `lastScoredTaskId` (numeric id compare via `compareTaskIds`) + `applyPendingHaulReviews` |
| `rollWorkerReliabilityNight` | EWMA (weight 0.2) of same-day standing-duty attendance: present 1, late 0.6, no_show 0 |
| `advanceDelegationNight` | closes overdue tasks; **critical + unreviewed + not auto-verified ⇒ `failed`** (`unreviewed_critical`); auto-verify requires an employed, available foreman seam with `autoVerify` and `taskReviewScore ≥ reviewThreshold` |
| `delegationQuality` | average review discipline across lifecycle tickets (auto-reviewed ok 0.6, manager-reviewed ok 1, reviewed_bad 0.1, failed/refused 0.3, verified/done 0.6); neutral 0.5 when nothing is scored |
| `calibration / taskReviewScore` | `min(delegationQuality(manager's tickets), performanceScore)`; gates `autoVerify` (Night + manual foreman override `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` 0.9) |

Separate defaults (matching `lat.md/machinery-labor.md`): `DEFAULT_PERFORMANCE_SCORE` 0.85, `DEFAULT_RELIABILITY_SCORE` 0.85, `DEFAULT_DELEGATION_QUALITY` 0.5.

## Trace

- **Exposed.** `coach_worker` (49.51), `warn_worker` (49.52), `set_autonomy_policy` (49.53), `get_worker_performance` (49.54) — single entries, provider-visible, non-placeholder; `verify_task` (113) available only when an employed worker exists. Provider schema carries `worker_id`, `reviewThreshold`, `autoVerify`, `task_id`, `outcome`, `reviewer_id`.
- **Reachable.** `coach_worker` needs a completed task (`VALIDATION_ERROR` + `enablingTool: 'assign_task'`). `warn_worker` needs an employed worker. `set_autonomy_policy` needs an employed **foreman** (`FOREMAN_NOT_AUTHORISED` + `enablingTool: promote_worker|hire_worker`) that is `workerAvailable`. `verify_task` needs a task (or a `haul` work order with an operator) and a supervising reviewer.
- **Executed.** All mutations write `state.workerSeams` / `state.taskAssignments` / `worker.reviewState`; `verify_task` also writes `recordVerificationOutcome` and calls `assertWithholdingReconciled`.
- **Effective — critical work blocks pay.** `advanceDelegationNight` runs before payroll in `createLaborSystem`; a newly failed critical ticket feeds `failedReviewWithholdingCents` to `settleWorkerPay`, which escrows (not pays) the task-hour part of the accrual into `worker.withheldPayCents` and emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'`. Re-reviewing as `ok` releases the escrowed amount to `wagesPayableCents` (bounded by `failedTaskWithholdingCents` and the seam's held amount). `verifyTask` is the sole writer of the review flag and refuses a terminal ticket (`TASK_NOT_REVIEWABLE`) except a failed-critical reopen.
- **Effective — scores feed real outcomes.** `workerSkillFactor` (performance/skill/fatigue) multiplies harvest settlement in `crop-completion-harvest.ts`; `performanceScore` and `specialtySkillFactor` feed `gradeTaskWork`; `noShowProbFor` drives `rollTaskAttendance`; `resignationRisk` drives the Night quit lottery when morale ≤ `QUIT_MORALE_FLOOR`.
- **Observable.** Observation `readiness.crew[]` includes `performance`, `taskReviewScore`, `reviewThreshold`, `autoVerify`, `dutyStatus`; `reviewBacklog` lists critical unreviewed tasks; `delegationPolicies` gives a per-foreman projected auto-verified/fails-closed count computed from the same `nightAutoVerify` authority. `get_worker_performance.reviewWithheldCents` exposes the escrow.
- **Settled and durable.** Withheld pay is included in NAV payables alongside `wagesPayableCents` (`scoring.ts` — excludes double counting with `accounts_payable`); `assertWorkerSeams`-family invariants bound `performanceScore`/`reliabilityScore` to `[0,1]` and non-negative counters; `retireSettledTaskAssignments` caps ticket retention; `lastScoredTaskId` prevents re-scoring.
- **Repeatable.** A warning or coaching action is capped; a task is scored once; a second review of a verified ticket returns `TASK_NOT_REVIEWABLE`; a review is idempotent only via the dispatcher's call-content key.

## Evidence matrix

| Gate | Result | Symbol | Evidence |
|---|---|---|---|
| Quality / reliability / review kept separate | ✅ | `performanceScore`, `reliabilityScoreFor`, `delegationQuality` | source-verified |
| Task scored once (numeric id order) | ✅ | `advanceWorkerPerformanceNight`, `compareTaskIds`, `lastScoredTaskId` | source-verified |
| Attendance → reliability EWMA | ✅ | `rollWorkerReliabilityNight` | source-verified |
| Critical unreviewed fails before payroll | ✅ | `advanceDelegationNight` (called before `settleWorkerPay`) | source-verified |
| Failed-review withholding + release | ✅ | `failedReviewWithholdingCents`, `settleWorkerPay`, `verifyTask` release | source-verified |
| Foreman autonomy gate uses one authority | ✅ | `nightAutoVerify` | source-verified |
| Conduct reporting | ✅ | `runner/conduct.ts#deriveConductProfile` → `delegationQualityPct` | source-verified |
| Withheld pay in NAV | ✅ | `scoring.ts` payables (wages + withheld) | source-verified |

## Findings

No defect found in this stage. CW-10 (setSpendLimit) and CW-09 (delegateWorkOrder idempotent early return) sit in stage 04 but touch review authority adjacency; see [findings-and-fixes.md](findings-and-fixes.md).

