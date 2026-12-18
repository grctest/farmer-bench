# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Gates assessed:** Executed, Observable/recoverable, Settled. **Result: Pass with caveat (F-H3).** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| No-show driven by reliability/noShowProb + TASK_KIND_SPECS | `task-assignments.ts#noShowProbFor` :432-439; `rollTaskAttendance` callers `planChore:1007-1014` and `scheduler/index.ts:910-936`; ticket/work order pauses with `WORK_ORDER_PAUSED` and a recovery message | source-verified |
| Injury removes foreman | `rollInjury` Night :826-861 → `workerAvailable` false (`labor.ts:499-510`); comp claim posted :1017-1060 | source-verified |
| Quit removes foreman | Night morale quit roll :881-910 (`resignationRisk`), `WORKER_QUIT` notice, accrued wages remain payable | source-verified |
| Failed review fails closed | `advanceDelegationNight` :600-618 sets `status:'failed'`, records `unreviewed_critical` outcome :632-644; `settleWorkerPay` withholds (`labor.ts:399-441`) | source-verified |
| Failed review recoverable | owner/manager reopening via `verifyTask` :347-412 releases `min(withheld, hours*wage)`; `reinstruct_task` :763-819 | source-verified |
| Full span rejects specifically | `assignReport` :246-251 `SPAN_EXCEEDED`; `assertOrgHierarchy` :191-213 | source-verified |
| Blocked operation rejects; no cash mint/crash | `delegateWorkOrder:859-861` returns before mutation; `FOREMAN_NOT_AUTHORISED` registered; overloaded code lacks enabling tool (F-H3) | source-verified |
| No hidden-state gate on recovery | alerts name `get_task_queue`, `verify_task`, `rest_worker`, `delegate_work_order`, `set_autonomy_policy` (`observe-views.ts:4986-5033`, `delegation tool :106-111`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `delegate_work_order`, `verify_task`, `assign_report`, `reinstruct_task`, `rest_worker`, `get_task_queue`, `get_worker_performance`.
- **Registration/availability:** delegation tools gated on an employed worker; recovery reads `'*'`.
- **Handler:** each refusal branch returns the original state object (non-destructive); `verifyTask` releases escrow only on a successful reopening.
- **Engine mutation:** pause/operator release, `status:'failed'`, `withheldPayCents`, `employed:false`, `injury`/`illness`.
- **Scheduler/Night caller:** no-show check in scheduler dispatch; injury/illness/quit in Night `createLaborSystem`; fail-closed in `advanceDelegationNight`.
- **Persisted state/invariants:** `assertWithholdingReconciled` after review; hierarchy/seam invariants at phase boundary.
- **Observation/alert:** `WORK_ORDER_PAUSED`, `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED`, `crew:review_backlog`, `crew:foreman_blocked_order`.
- **Ledger/NAV:** no path mints cash; comp claims debit insurance/cash with a posted ledger entry; withheld wages escrowed and reconcilable.
- **Exact source symbols:** `noShowProbFor`, `rollInjury`, `resignationRisk`, `advanceDelegationNight`, `settleWorkerPay`, `assignReport`, `verifyTask`, `reinstructTask`.
- **Evidence class:** source-verified.

## Assessment

All guard paths fail safely and are recoverable with disclosed enabling tools. The only caveat is F-H3: a foreman blocked-order rejection is reported as `FOREMAN_NOT_AUTHORISED` without an enabling tool, making recovery less discoverable than the notice layer otherwise allows. No runtime probe performed.
