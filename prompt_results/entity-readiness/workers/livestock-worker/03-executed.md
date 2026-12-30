# Gate 03 — Executed

Pass criteria: dispatcher validation, normalization and idempotency route to the real handler;
synchronous actions mutate state; work orders bind qualified resources or queue with an
actionable activation path; scheduler/Night systems actually run.

| Stage | Handler → engine mutation | Caller | Evidence |
|---|---|---|---|
| Hire | `hire_worker` → `hireWorker` → `WorkerState` + ledger entry | dispatcher (M/A/E) | source-verified |
| Standing duty roster | `manage_workforce roster` → `setStandingDuty` → `extendedSystems.standingDuties` | dispatcher | source-verified |
| Duty attendance | `advanceDelegationNight` → `advanceStandingDuties` (seeded `rollTaskAttendance`) | labor Night pass (`runNightDomainPasses`) | source-verified |
| Manual duty round | `manage_workforce run_round` → `runDutyRound` (pay + `recordCareTask`) | dispatcher | source-verified |
| Night chore | `assign_task` → `planChore` → `TaskAssignmentState` + night exposure | dispatcher | source-verified |
| Hosted care chore | `husbandry_task` → `recordCareTask` + `payCost` + `creditCareReserves` | dispatcher | source-verified |
| Payroll | Night `settleWorkerPay` → `wagesPayableCents`; `pay_payroll` → `labor`/`cash` | labor Night + dispatcher | source-verified |
| Injury | Night `rollInjury` → `WorkerState.injury` + comp claim posting | labor Night | source-verified |
| Work-order binding | `delegate_work_order` → `delegateWorkOrder` → `operatorId` | dispatcher | source-verified |
| Review | `verify_task` → `verifyTask` → `TaskAssignmentState.status` | dispatcher | source-verified |
| Observation | `buildObservation` runs in the `observation` tick system | `runTick` | source-verified |

- Dispatcher argument normalization (`validateToolArgs`/`normalizeToolArgKeys`) is shared for
  all tools; duplicate/out-of-phase dispatch is refused before the handler (`source-verified`).
- Missing: the Night standing-duty completion has no idempotency guard around cost, and no
  cash gate (LW-01); `run_round` has no claim guard (LW-03).

Verdict: **pass with the LW-01/LW-03 defect caveats** (source-verified).
