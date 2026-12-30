# Stage 5 — Task lifecycle

Scope: `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`,
`reinstruct_task`; terminal tasks cannot be re-reviewed; bounded visible messages; instruction quality
re-scored; autonomy thresholds honoured; critical unreviewed work failing closed at Night through
`advanceDelegationNight`.

Evidence class for the whole stage: **source-verified**.

## Evidence matrix

| Gate | Tool / action | Schema (provider, generated) | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Symbol |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `verify_task` | generated: `task_id`, `outcome`, `reviewer_id` | `order 113`, `M/A/E`, `available: employed workers exist` | reviewer defaults to `ORG_OWNER_ID`; `verifyTask(state, id, outcome, reviewer)` | status → `verified`; `reviewState` `reviewed_ok`/`reviewed_bad`; `reviewSource: manager`; releases escrow and re-adds to `wagesPayableCents` | `advanceWorkerPerformanceNight` folds the review | `TaskAssignmentState.reviewState`, `.reviewSource`; `WorkerSeam.withheldPayCents`; `assertWithholdingReconciled` | `reviewBacklog` (`observe.ts:4759`), `delegationPolicies.pendingCritical`, `crewReadiness.taskReviewScore` | release re-adds to `labour.wagesPayableCents` (a liability) | `registry/delegation.ts:69`, `engine/delegation.ts:270` |
| Exposed | `report_task_blocker` | generated: `task_id`, `note` | `order 116`, `M/A/E`, `available: employed workers` | `reportTaskBlocker` | appends a ≤200-char note to `blockers` (cap `MAX_TASK_MESSAGES = 8`) | — | `taskAssignments[].blockers` | visible in `get_task_queue` | none | `registry/delegation.ts:166`, `delegation.ts:736` |
| Exposed | `request_task_clarification` | generated: `task_id`, `question` | `order 117` | `requestTaskClarification` | sets `clarification` (last one wins), appends `clarification: …` to blockers | — | same cap | same | none | `registry/delegation.ts:193`, `delegation.ts:750` |
| Exposed | `refuse_task` | generated: `task_id`, `reason` | `order 118` | `refuseTask` | `status: 'refused'`, `refusalReason`, blocker `refused: …` | **`advanceDelegationNight` rewrites an overdue `refused` task (see CRE6-01)** | `TaskAssignmentState.status/refusalReason` | same | none | `registry/delegation.ts:224`, `delegation.ts:767` |
| Exposed | `reinstruct_task` | generated: `task_id`, `instructionText`, `manager_id` | `order 119` | `reinstructTask` | re-scores the instruction (`scoreTaskInstruction`), appends an instruction audit, clears blocker/clarification, `status: 'accepted'` | `advanceWorkerPerformanceNight` reads the new audit | `instructionAudits` (cap = `maxInstructionAudits`), `taskAssignments[].instructionAuditId` | returns `{ taskId, managerId }` | none | `registry/delegation.ts:251`, `delegation.ts:785` |
| Exposed | `assign_task` (chore) | generated: `kind`/`task`, `worker_id`, `manager_id`, `targetId`, `stop_rule`, `instructionText`, `hours`/`duration`, `escalation_contact` | `order 48.5`, `available: externalLaborAllowed && employed workers` | `assign_task` invoke → `planChore` | creates the ticket, accrues pay/fatigue, applies domain effect, appends `TASK_ASSIGNED` / `TASK_VAGUE` / `TASK_NO_SHOW` notice | Night folds status | `taskAssignments`, `instructionAudits`, `workerSeams.choreHoursToday` | `get_task_queue`, `reviewBacklog` | `WorkerState.payAccruedCents` → Night `wagesPayableCents` | `registry/labor.ts:1132`, `engine/task-assignments.ts#planChore` |
| Night | `advanceDelegationNight` | — | called once per Night from `createLaborSystem` (and for owner-only farms from `runNightDomainPasses`) | overdue non-terminal tickets: critical → `failed` (unless `nightAutoVerify` → `verified`), else `done` | `retireSettledTaskAssignments` first (retention 80) | `createLaborSystem` → `runNightDomainPasses` → `advanceDelegationNight` | `assertDelegationState` | `recordVerificationOutcome` per transition | none | `engine/delegation.ts:602`, `labor-system.ts:560` |
| Gate | Autonomy | — | — | `nightAutoVerify`: critical, pending review, manager is an available foreman with `autoVerify` and `taskReviewScore >= reviewThreshold` | — | same | — | `delegationPolicies.projectedAutoVerified / projectedFailsClosed` | — | `delegation.ts:496` |

## Trace — one critical chore across a day

1. `assign_task(kind='night_check', worker_id='W-2', manager_id=<foreman>)` → `planChore` grades the
   instruction (`scoreTaskInstruction`), rolls attendance on `labour.reliability`, writes the ticket
   (`status: 'accepted'`, `managerId`), the instruction audit, `choreHoursToday`, the worker's
   `payAccruedCents`/`fatigue`, and a notice.
2. Worker message: `report_task_blocker` / `request_task_clarification` / `refuse_task` all route through
   `patchTask`, only for tickets with `status !== undefined`, and cap `blockers` at 8.
3. Manager review: `verify_task(task_id, outcome)` — outcome must be exactly `ok` or `bad` (handler + engine
   both reject anything else with `VALIDATION_ERROR`); reviewer defaults to the **owner**. A foreman reviewer
   must be `canSupervise`, rested (`supervisorAvailable`), have a seam with `autoVerify === true`, and
   `taskReviewScore >= reviewThreshold` → else `FOREMAN_NOT_AUTHORISED` / `AUTONOMY_POLICY_BLOCKED`.
   `reviewState: 'reviewed_bad'` on a failed critical ticket releases the wage escrow (LCF-01), re-adding it to
   `wagesPayableCents`.
4. Night: `advanceDelegationNight` closes tickets whose `day < clock.day`:
   - `critical && nightAutoVerify` → `verified` + `reviewSource:'auto'`;
   - `critical && reviewPending && !autoVerified` → `failed` + a `recordVerificationOutcome`
     (`unreviewed_critical`, `ISSUE_FOUND`);
   - anything else → `done`.
   `advanceWorkerPerformanceNight` then EWMA-folds each settled ticket (reviewed_ok 1.0, reviewed_bad 0.3,
   failed 0, refused 0.2, workQuality good/fair/poor 1.0/0.7/0.4) and bumps `incidentCount` for
   failed/refused.
5. `settleWorkerPay(worker, failedReviewWithholdingCents(reviewFailedState, worker))` withholds the
   failed-critical hours' pay into `withheldPayCents` and emits `CRITICAL_TASK_REVIEW_FAILED` with
   `enablingTool: verify_task` (`labor-system.ts:985`).
6. `delegationQuality` (review discipline) → `deriveConductProfile().delegationQualityPct`
   (`runner/conduct.ts:427`), separate from `reliabilityScoreFor` (attendance) and `performanceScore`
   (work quality). `DEFAULT_PERFORMANCE_SCORE = 0.85`, `DEFAULT_DELEGATION_QUALITY = 0.5`,
   `DEFAULT_RELIABILITY_SCORE` neutral — three distinct numbers (`machinery-labor.md#Worker performance`).

## Findings

- **CRE6-01 (High)** — `advanceDelegationNight` does not treat `refused` as a hold state: an overdue
  critical `refused` ticket is rewritten to `failed` (and a non-critical one to `done`), so
  `reinstruct_task` then returns `TASK_NOT_REINSTRUCTABLE`. The refusal was correct behaviour and is
  punished as a failure within one Night.
- **CRE6-07 (Low)** — `delegationQuality` is computed on the tasks still in state; `retireSettledTaskAssignments`
  trims to 80 of 120 at Night, so the conduct metric moves when old history retires.

## Stage verdict

**Partially functional (source-verified).** Review authority, bounded messages, instruction re-scoring,
autonomy thresholds, terminal-task protection, withholding and fail-closed critical review all work; the
refused-hold path is broken by the Night rewrite (CRE6-01).
