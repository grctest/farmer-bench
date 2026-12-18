# Stage 6 — Failure modes

**Stage verdict: Partially functional.** Night fail-closed, notices, worker-unavailable recovery and urgency paths are wired; the previously dead Night emergency resolver now has a live caller (`resolvePersistedNightEmergencies`, `labor-system.ts:557`) and is **not** re-reported (see `findings-and-fixes.md#resolved-since-prior-audit`). The material open defect is **D-05 (Critical)**: a single failed critical task re-withholds the same wage amount on every subsequent Night, escrow grows beyond the one-task release cap, and an owner's successful review can throw `assertWithholdingReconciled` as a harness fault.

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` / 365 days. No run executed.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `verify_task` (see stage 5 — `outcome` not advertised, so the agent cannot record `bad`), `assign_task`, `delegate_work_order`, `rest_worker`/`set_worker_schedule`, `hire_worker` (worker-unavailable cover), `get_worker_performance`, `get_notices`, `get_observation`. Urgency premiums and `WORK_ORDER_REASSIGNED` are disclosed as notices, not as separate tools. |
| Registration / availability | `delegationToolEntries` (112–120.5) and `laborToolEntries` gated on an employed worker; `get_notices`/`get_observation` are phase `'*'` reads (`observe.ts#observeToolEntries`). |
| Handler | `delegate_work_order` maps `OPERATOR_EXHAUSTED → rest_worker`, `OPERATOR_NOT_QUALIFIED → manage_workforce`, `WORK_ORDER_NOT_QUEUED → activate_work_order`, `UNKNOWN_WORK_ORDER → get_work_orders` (`delegation.ts:313–321`); `assign_task` returns `OPERATOR_EXHAUSTED` with `enablingTool:'rest_worker'` (`labor.ts:1171–1194`). |
| Engine mutation | `advanceDelegationNight` (`delegation.ts:580–657`) fails overdue critical tasks that are unreviewed and not auto-verified (600–617), stamps `reviewState`/`reviewSource` on auto-verified ones (614–616), and emits a **once per status transition** `unreviewed_critical` / `delegated_review:auto` verification record (622–655). `resolvePersistedNightEmergencies` (`labor-system.ts:464`) is called at 557; `delegationAdvanced` prevents a second Night advance (528, 636–649). |
| Withholding arithmetic | `failedReviewWithholdingCents` (`labor.ts:477–495`) sums `hours × hourlyWageCents` for every task with `status === 'failed' && reviewState !== 'reviewed_ok'`. `createLaborSystem`'s Night wage loop (`labor-system.ts:959–966`) passes that amount into `settleWorkerPay` every Night. `settleWorkerPay` (`labor.ts:399–441`) caps the hold to current accrual and **adds** it to `withheldPayCents` (424–426), emitting `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` (430–439). `taskAssignmentRetirable` (`task-assignments.ts:731–744`) refuses to retire a failed unreviewed task, so the source of the repeated hold persists. |
| Release / crash path | `verifyTask` (`delegation.ts:403–448`) releases `min(currentEscrow, oneTask.hours × wage)` on an owner `ok` reopen of a failed critical task, then calls `assertWithholdingReconciled` (448). The invariant (`labor.ts:449–474`) throws `TypeError` when escrow remains but no `failed`/`reviewed_bad` task backs it. With ≥2 Nights of withholding on one task, `release < escrow`, so the successful review throws → `classifyToolError` maps an unexpected throw to `HARNESS_ERROR` (`tools/tool-codes.ts`) and the attempt fails (D-05). |
| Scheduler / Night caller | `runNightDomainPasses` (`labor-system.ts:519–559`) runs `advanceDelegationNight` → `rollWorkerReliabilityNight` → `advanceWorkerPerformanceNight` before `resolvePersistedNightEmergencies`; `tick.ts#CANONICAL_SYSTEM_ORDER` places `labor` (36) before `finance` (40), so failure/withholding ordering precedes payroll in the same tick. Scheduler reassignment (`scheduler/index.ts:1404–1415`) and `CAPACITY_SHORTFALL → hire_contractor` (1386–1401) are the unavailable-hand recovery notices. |
| Persisted state / invariants | `notices[]` with stable `uniqueNoticeId`, `workerSeams[].withheldPayCents`, `labour.wagesPayableCents`, `extendedSystems.verification.outcomes`, `taskAssignments[].status`. `assertDelegationState` and `assertWithholdingReconciled` are the two guards; `assertStateInvariants` runs them at Night close/snapshot. |
| Observation / alert | `get_observation` publishes `reviewBacklog.criticalUnreviewed`, `readiness.delegationPolicies.projectedFailsClosed`, and notices with enabling tools (`observe.ts:4625–4649`); `get_worker_performance` publishes `reviewWithheldCents` and failed task ids (`labor-performance.ts:141–146`); the withholding notice names `verify_task` (`labor-system.ts:977–981`). |
| Ledger / NAV settlement | Wages accrue to `wagesPayableCents`; only `pay_payroll` debits cash once (`labor-payroll.ts#laborPayrollToolEntries`, CHANGELOG "one call settles the bill once"). Repeated withholding therefore moves money between accrued pay and escrow without a second cash posting — a wage-bill misstatement, not minted cash. |
| Exact symbols / evidence class | `engine/delegation.ts#advanceDelegationNight/#nightAutoVerify/#verifyTask`, `engine/labor-system.ts#runNightDomainPasses/#resolvePersistedNightEmergencies`, `engine/labor.ts#failedReviewWithholdingCents/#settleWorkerPay/#assertWithholdingReconciled`, `engine/task-assignments.ts#taskAssignmentRetirable`, `engine/scheduler/index.ts#runScheduler`, `runner/tool-codes.ts#classifyToolError`. **source-verified**. |

## Evidence matrix

| Claim | Code | Evidence class |
|---|---|---|
| Critical unreviewed work fails closed at Night | `delegation.ts:600–617` | source-verified |
| Failure ordering precedes payroll | `tick.ts:26–40`; `labor-system.ts:528/557` | source-verified |
| Reassignment / shortfall notices have live emitters | `scheduler/index.ts:1386–1415` | source-verified |
| Night emergency resolver now has a caller | `labor-system.ts:557` | source-verified (resolved item) |
| Repeated withholding from one failed task | `labor.ts:477–495`; `labor-system.ts:959–966`; `settleWorkerPay:424–426`; `task-assignments.ts:736` | source-verified (arithmetic) |
| Release capped to one task's wages | `delegation.ts:406–412` | source-verified |
| Residual escrow triggers a thrown invariant | `delegation.ts:448`; `labor.ts:465–473` | source-verified (source-derived arithmetic) |
| No runtime confirmation of the crash | no dispatcher probe authorized | not re-probed |

**Finding raised in this stage:** **D-05 (Critical)** — see `findings-and-fixes.md`.
