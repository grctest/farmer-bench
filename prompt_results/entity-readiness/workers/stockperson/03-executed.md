# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

**Section-3 stages covered:** 4 (scheduling/capacity/duties), 5 (task assignment/delegation/review authority), 6 (payroll/morale/retention execution).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Dispatcher route/normalization | `tools/registry-types.ts#normalizeToolArgKeys` L354; `tools/registry.ts#TOOL_BY_NAME`/`#findTool` L908–1006; `runner/dispatcher.ts#invokeToolCore` (phase lock `PHASE_NOT_ALLOWED`, round budget) | source-verified |
| Skill prices work | `workforce.ts#workerSkillFactor` L1190–1209 → `task-assignments.ts#planChore` L1104–1115 (`gradeTaskWork`) via `registry/labor.ts` L1251; also `crop-completion-harvest.ts` L1379 and `registry-livestock.ts` L1747 | source-verified |
| Duty booking/manual round | `workforce.ts#setStandingDuty` L343–413; `#runDutyRound` L527–585 (posts `pay()` + `recordCareTask`) | source-verified |
| Night duty pass actually runs | `delegation.ts#advanceDelegationNight` L580–584 calls `advanceStandingDuties`; `labor-system.ts#createLaborSystem` L647–650, owner-only L636; `tick.ts#CANONICAL_SYSTEM_ORDER` L26–36 contains `labor` | source-verified |
| Night duty cost bypass | `workforce.ts#advanceStandingDuties` L760–762 calls `recordCareTask` only — no `pay()`, no `creditCareReserves` (contrast `runDutyRound` L552–561 and `animal-care.ts` L586–615) | source-verified |
| Attendance/idempotency | `workforce.ts#nextDutyCompletionId` L307–317 (unique ids); `rollTaskAttendance` (`task-assignments.ts` L525–562); `noShowProbFor` L432–439; `care.ts#careTaskClaimedThisTick` L~500 | source-verified |
| Chore binding & specialty | `task-assignments.ts#planChore` L966–984 stockperson gate; `labor.ts#recordOperatorHoursWorked` L596–620; `night_check`/`lambing_watch` stamp `nightWorkExposure`/`nightWorkRecoveryDays` in `registry/labor.ts` L1377–1404 | source-verified |
| Delegation authority/spend cap | `delegation.ts#delegateWorkOrder` L823–916 — `APPROVAL_REQUIRED` via `withinSpendAuthority`; `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts` L68); qualification callback from `registry/delegation.ts` L291–297 | source-verified |
| Review authority | `delegation.ts#verifyTask` L266–404 — owner or foreman with `setAutonomyPolicy`; `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` L41; `settleWorkerPay` withholding (`labor.ts` L399–441) | source-verified |
| Overtime/role band | `labor.ts#updateWorkerDay` L177–199 + `OWNER_OPERATOR_BANDS.overtimeMultiplier` L522–525 from `labour.json` owner_operator 1.5 | source-verified |
| Injury/illness/quit execution | `labor-system.ts#rollInjury` L245–309, `#rollWorkerIllness` L316–334, quit lottery L881–910; `workerAvailable` (`labor.ts` L499–510) gates out | source-verified |
| Payroll once-only | `labor-payroll.ts#pay_payroll` L19–198 debits cash once; Night `wagesPayableCents` accrual in `labor-system.ts` L963–968, L1102–1145 | source-verified |

## Trace

- **Public tool/action & schema:** `manage_workforce {action:'roster'|'run_round'|'gaps', task, herdId, assignees, intervalDays, dutyId, workerId}`; `assign_task {kind:'night_check'|'lambing_watch'|'feeding_assist', ...}`; `delegate_work_order {workOrderId, workerId, managerId}`; `verify_task {taskId, outcome, reviewerId}`; `pay_payroll`, `coach_worker`, `warn_worker`, `set_autonomy_policy`.
- **Registration/availability:** `manage_workforce` M/A/E; `assign_task` requires an employed worker (`registry/labor.ts#assign_task` `available` L1120); delegation/review tools appear only with an employed worker (`scheduler.md#Supervisor hierarchy`).
- **Handler → engine mutation:** `setStandingDuty` writes `StandingDutyRecord` with `lastDoneYearIndex/lastDoneDay` from the clock; `runDutyRound` pays `CARE_TASK_SPECS[task].costCents` and records the care task; `planChore` creates a lifecycle ticket and accrues pay/fatigue/hours; `runDutyRound`/`advanceStandingDuties` write `DutyCompletionRecord` with `status`.
- **Scheduler/Night caller:** Night pass `createLaborSystem` → `advanceDelegationNight` → `advanceStandingDuties` (all stock duty rounds at Night); duty hours are read back once through `workforce.ts#dutyHoursForWorkerOnDay` L948–974 by `labor-system.ts` L670–680 and applied at Night (`orderHours = 0` at Night, L756–758); `operatorQualifiedForOperation` gates field-work orders.
- **Persisted state/invariants:** `StandingDutiesState.duties/completions` on `ExtendedSystemsState`; `WorkerState.nightWorkExposure/nightWorkRecoveryDays/fatigue/payAccruedCents`; `TaskAssignmentState`; `invariants-extra.ts#assertStandingDutiesState` L1744+; `invariants.ts` L156 calls it.
- **Observation/alert:** `standingDutyAlerts` (`workforce.ts` L855–878) → `observe-views.ts` L5059; notices `DUTY_NO_SHOW`, `DUTY_LATE`, `DUTY_UNAVAILABLE`, `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED`.
- **Ledger/NAV:** `runDutyRound` → `pay()` → `CARE_EXPENSE_ACCOUNTS[task]`/cash; `advanceStandingDuties` → **no supply-cost posting** (STK-01); Night `settleWorkerPay` → `wagesPayableCents`, `pay_payroll` debits cash once; workers-comp/injury claims posted once (`labor-system.ts` L849–860, L1125+).
- **Exact symbols:** `setStandingDuty`, `runDutyRound`, `advanceStandingDuties`, `advanceDelegationNight`, `createLaborSystem`, `planChore`, `delegateWorkOrder`, `verifyTask`, `workerSkillFactor`, `rollInjury`, `settleWorkerPay`, `pay_payroll`, `dutyHoursForWorkerOnDay`.
- **Evidence class:** source-verified (all rows); no runtime probe.

## Assessment

**Partial.** Chore/care/diagnostic/delegation/review paths execute against real handlers and state; Night duty rounds do run. Execution is defective in one place: **STK-01** — `advanceStandingDuties` records the care task (health gain, ledger stamp, diagnostics) but never posts `CARE_TASK_SPECS[task].costCents` and never credits feed/water reserves, whereas the manual `run_round` posts the cost and the day `husbandry_task` posts cost plus reserve credit. Consequently Night duty rounds deliver vaccinate/vet/deworm/foot_trim/shear health effects without charging for supplies. Idempotency, attendance and uniqueness are otherwise real (unique completion ids, per-tick care claim, once-keyed ledger helpers).

## Findings raised here

STK-01 (High), STK-04 (Low — skill/performance not consumed by herd-health outcomes at execution).
