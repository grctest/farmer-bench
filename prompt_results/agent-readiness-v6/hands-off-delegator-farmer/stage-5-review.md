# Stage 5 — Review

Close or recover the review loop with `verify_task`, `report_task_blocker`,
`request_task_clarification`, `refuse_task`, `reinstruct_task`, plus
`coach_worker`/`warn_worker`.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | All seven tools are registered once (delegation.ts:69, 163, 190, 221, 248; labor-performance.ts:23, 51). |
| Reachable | Write-side tools require an employed worker; `verify_task` resolves the reviewer to the task manager, explicit reviewer, or owner (delegation.ts:82-93). |
| Executed | `verifyTask` (delegation.ts:226) enforces terminal-state guards, manager-only review, foreman autonomy policy, and records the outcome. `reinstructTask` (delegation.ts:609) re-scores the instruction and audits it. |
| Effective | Reviewed tasks become `verified` with `reviewState`/`reviewSource`; withheld wages release on an owner `ok` re-review (delegation.ts:358-377). `advanceWorkerPerformanceNight` folds outcomes into the rolling score once. |
| Observable/recoverable | Rejection codes: `TASK_NOT_REVIEWABLE`, `NOT_TASK_MANAGER`, `MANAGER_EXHAUSTED`, `AUTONOMY_POLICY_BLOCKED`, `FOREMAN_NOT_AUTHORISED`, `TASK_NOT_REINSTRUCTABLE`. |
| Settled/durable | `reviewState`, `reviewSource`, `withheldPayCents`, `wagesPayableCents` reconcile via `assertWithholdingReconciled` (delegation.ts:400). |
| Repeatable/economical | Second review cycle permitted for owner re-open of failed critical tasks. |

## Per-stage trace

- **Tool/schema:** `verify_task {taskId, outcome: ok|bad, reviewerId?}`;
  `report_task_blocker {taskId, note}`; `request_task_clarification {taskId, question}`;
  `refuse_task {taskId, reason}`; `reinstruct_task {taskId, instructionText, managerId?}`;
  `coach_worker {workerId}`; `warn_worker {workerId}`.
- **Registration/availability:** per matrix.
- **Handler:** `src/farmbench/engine/delegation.ts#verifyTask`,
  `#reinstructTask`, `#reportTaskBlocker`, `#requestTaskClarification`,
  `#refuseTask`; `src/farmbench/engine/worker-performance.ts#coachWorker`,
  `#warnWorker`.
- **Engine mutation:** task ticket status/review fields; worker seam score,
  coaching/warning counts.
- **Scheduler/Night caller:** `advanceDelegationNight` +
  `advanceWorkerPerformanceNight` (labor-system.ts:495-497).
- **Persisted state/invariants:** task assignments, worker seams,
  `assertWithholdingReconciled`, `assertDelegationState`.
- **Observation/alert:** `get_task_queue`, `get_worker_performance`.
- **Ledger/NAV:** released wages return to `wagesPayableCents`.
- **Source symbol:** `src/farmbench/engine/delegation.ts#verifyTask`,
  `src/farmbench/engine/task-assignments.ts#planChore`, `#gradeTaskWork`,
  `#reliabilityScoreFor`, `src/farmbench/engine/labor.ts#failedReviewWithholdingCents`.
- **Evidence class:** source-verified.

## Findings in this stage

- **D-01 (High):** review outcomes never reach rankability (see findings).
- **D-04 (Medium):** `verify_task` maps any outcome string other than `bad`
  to `ok` (delegation.ts:81), so a typo silently records a good review.
