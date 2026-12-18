# Stage 5 — Review

**Stage verdict: Partially functional.** The review loop is implemented end-to-end in the engine: manager-only authority, terminal-task guards, foreman autonomy grant with a 0.9 critical-override floor, instruction re-scoring/auditing, bounded blocker/clarification/refusal messages, distinct reliability/performance/delegation-quality metrics and rolling nightly scoring. **The provider-facing `verify_task` schema omits both `outcome` and `reviewer_id`** (D-03, High): the handler therefore coerces every provider review to `ok` and defaults the reviewer to the task's manager/owner, so a schema-driven agent cannot record a bad review or choose a reviewer. `reinstruct_task.manager_id` is also absent (D-07, Low).

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` / 365 days. No run executed.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `verify_task` order 113 (M/A/E), exported keys `{action, nightMove, owner_hours, policy_id, task, task_id, verb, dry_run}` — **no `outcome`, no `reviewer_id`/`reviewerId`**. `reinstruct_task` order 119 exported keys `{action, instruction, instructionText, task, task_id, verb, dry_run}` — **no `manager_id`**. `report_task_blocker` / `request_task_clarification` / `refuse_task` export `task_id` plus `note`/`question`/`reason` and are complete. `get_worker_performance` / `get_task_queue` reads are complete. |
| Registration / availability | All five write tools are in `delegationToolEntries` (113, 116–119) with `available = employed worker exists` (`delegation.ts:73–74, 167–168, 194–195, 225–226, 252–253`); reads `get_org_chart`/`get_task_queue` are phase `'*'`. `verify_task`'s provider-visible domain is `labor`. |
| Handler | `delegation.ts:77–114`: `outcome = stringArg(input,'outcome') === 'bad' ? 'bad' : 'ok'` (81 — **every provider review becomes `ok`**); `reviewerId = explicitReviewer ?? managerReviewer ?? ORG_OWNER_ID` (82–93). `reinstruct_task` handler 256–270 defaults `managerId` to owner. `report_task_blocker`/`request_task_clarification`/`refuse_task` handlers 171–243 validate non-empty text. |
| Engine mutation | `engine/delegation.ts#verifyTask` (266–465): rejects terminal `done/verified/failed/refused` except owner reopen of a failed critical (333–356); foreman override requires `reviewerId === task.managerId`, `canSupervise`, `supervisorAvailable`, `autoVerify === true` and `taskReviewScore >= FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (335–343, 41); foreman without an autonomy grant returns `FOREMAN_NOT_AUTHORISED`, below-floor or no-autoVerify returns `AUTONOMY_POLICY_BLOCKED` (370–386). Writes `status:'verified'`, `reviewSource:'manager'`, `reviewState:'reviewed_ok'|'reviewed_bad'` (388–400), releases withheld pay on owner reopen of a failed task (403–448) and records a once-only `delegated_review:<outcome>` verification outcome (450–464). `reinstructTask` (763–819) calls `scoreTaskInstruction`, appends a bounded audit and re-opens the ticket; terminal tasks refused (778–784). `reportTaskBlocker`/`requestTaskClarification`/`refuseTask` (714–760) bound notes to `MAX_TASK_MESSAGES = 8` (691). |
| Scheduler / Night caller | Reviews happen inside M/A/E dispatcher rounds; Night `advanceDelegationNight` (`delegation.ts:580–657`) is the only automatic closer, and `advanceWorkerPerformanceNight` (`worker-performance.ts:270–331`) folds settled tasks once using `lastScoredTaskId` + numeric `compareTaskIds` (249–267). Haul reviews are folded by `applyPendingHaulReviews` (340–365). |
| Persisted state / invariants | `taskAssignments[].status/reviewState/reviewSource`, `workerSeams[].lastScoredTaskId/lastScoredHaulId`, `worker.reviewState`, `withheldPayCents`, `instructionAudits`. `assertDelegationState` (`invariants-extra.ts:680–751`) rejects invalid status/reviewState, verified-without-review, oversized messages, unknown work-order references. `assertWithholdingReconciled` (`labor.ts:449–474`) guards escrow. |
| Observation / alert | `get_task_queue` reports `status` and `supervisors`; `get_delegation_status` reports `lifecycleTasks[].reviewState`; `get_worker_performance` reports `delegationQuality`, `reviewThreshold`, `autoVerify`, `failedReviewTaskIds` and `reviewWithheldCents` with `enablingTool: 'verify_task'` (`labor-performance.ts:132–147`). `reviewBacklog.criticalUnreviewed` in observation (`observe.ts:4642–4649`). |
| Ledger / NAV settlement | `failedReviewWithholdingCents` (`labor.ts:477–495`) prices failed tasks at `hours × hourlyWageCents`; `settleWorkerPay` (399–441) escrows and emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'`; `wagesPayableCents` is the single payable bill and `pay_payroll` its one cash debit. |
| Exact symbols / evidence class | `tools/registry/delegation.ts#verify_task/#reinstruct_task/#report_task_blocker/#request_task_clarification/#refuse_task`, `engine/delegation.ts#verifyTask/#reinstructTask/#MAX_TASK_MESSAGES`, `engine/worker-performance.ts#taskReviewScore/#delegationQuality/#performanceScore/#advanceWorkerPerformanceNight`, `engine/labor.ts#failedReviewWithholdingCents/#assertWithholdingReconciled`, `engine/state/invariants-extra.ts#assertDelegationState`. **source-verified**. |

## Evidence matrix

| Claim | Code | Evidence class |
|---|---|---|
| Terminal tasks cannot be re-reviewed | `delegation.ts:333–356` | source-verified |
| Manager-only review + foreman autonomy grant | `delegation.ts:357–387`; `worker-performance.ts#setAutonomyPolicy` | source-verified |
| Instruction re-scoring and bounded audits | `delegation.ts#reinstructTask:792–818`; `task-assignments.ts#scoreTaskInstruction`, `FOUNDATION_BOUNDS` audit cap 200 | source-verified |
| Three distinct metrics | `task-assignments.ts#reliabilityScoreFor:419`; `worker-performance.ts#performanceScore:53`, `#delegationQuality:62` | source-verified |
| Rolling updates are once-only | `worker-performance.ts:288–293, 340–347` | source-verified |
| Provider cannot express `bad` or a reviewer | `exportToolSchemas()` key set; `delegation.ts:81–93` coercion/defaults | source-verified |
| Owner review of an accumulated escrow can throw a harness fault | `delegation.ts:406–412, 448`; `labor.ts:449–474`; `labor-system.ts:959–966` | source-verified (arithmetic) |
| No runtime confirmation | no dispatcher/provider/test invocation | not re-probed |

**Findings raised in this stage:** **D-03 (High)**, **D-05 (Critical, failure/release path detailed in stage 6)**, **D-07 (Low)** — see `findings-and-fixes.md`.
