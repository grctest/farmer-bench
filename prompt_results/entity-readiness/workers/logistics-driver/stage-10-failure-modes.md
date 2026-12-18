# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Gate:** `noShowProbFor`, `rollInjury` and `resignationRisk` remove availability and loads stay queued or reassignable; CDL failure, overloaded truck, frost axle breach, empty fuel reserve, queue timeout and failed review each reject specifically without losing inventory or minting cash, and none crash the harness.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| No-show rolls for work orders | `rollTaskAttendance` with `noShowProbFor` pauses the order `operator_no_show` with a reassign hint (`scheduler/index.ts:905-936`, `task-assignments.ts:432-439`) | source-verified |
| Injury removes availability | `rollInjury` (`labor-system.ts:245-309`), `workerAvailable` (`labor.ts:499-510`), scheduler pause on injury/illness (`scheduler/index.ts:861-867`) | source-verified |
| Quit removes availability | Night quit sets `employed:false` (`labor-system.ts:881-910`); `operatorQualifiedForOperation` rejects un-employed hand (`scheduler/index.ts:302`) → `operator no longer qualified` pause (`:938-962`); accrued wages survive | source-verified |
| Reassignment path | `delegate_work_order` binds a queued order to a new qualified hand (`delegation.ts:823-918`); `resume_work_order` resumes a paused one | source-verified |
| CDL / payload / GVW / axle rejection | specific codes `REGULATORY_BLOCK`, `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`/`AXLE_FROST_LIMIT` (`crop-haul.ts:367-449`, `scheduler/index.ts:394-416`) | source-verified |
| Empty fuel reserve | `FUEL_RESERVE_INSUFFICIENT` with `enablingTool:'refuel'` (`registry-work-order-activation.ts:983-995`) | source-verified |
| Queue timeout | `DELIVERY_DEFERRED` with `deferredBu`/`queueWaitHours` (`markets-tool-sell-spot.ts:738-752`); `SLOT_FULL`/`OUT_OF_HOURS` in delivery booking | source-verified |
| Failed review recoverable, non-destructive | `settleWorkerPay` withholds; `verify_task` releases; no freight minted on gate rejection (`labor.ts:399-441`, `logistics.ts:1198-1228`) | source-verified |
| CDL gate unreachable (no failure to exercise) | all haul destinations ≤42 km ≪150 mi → `REGULATORY_BLOCK` cannot fire in normal play → **LOG-02** | source-verified |

## Complete trace

- **Public tool/action + schema:** `delegate_work_order`, `resume_work_order`, `verify_task`, `refuel`, `rest_until_fit`, `hire_worker`, `train_worker`, `manage_workforce certify`.
- **Registration/availability:** scheduler/delegation/labor/logistics domains; rejection codes are registered in `tool-codes.ts` (`DOMAIN_REJECTION_CODES`).
- **Handler:** `pauseWorkOrder`, `rollTaskAttendance`, `rollInjury`, `settleWorkerPay`, gate verdicts.
- **Engine mutation:** order `paused_operator`/`pausedReason`; worker `injury`/`employed:false`; no inventory or cash mutation on a gate rejection.
- **Scheduler/Night caller:** per-tick scheduler re-evaluates attendance and qualification; Night labor rolls injury/illness/quit.
- **Persisted state & invariants:** paused orders keep `progressPct`/worked hours; `assertDelegationState` bounds progress; ledger balanced.
- **Observation/alert:** `WORK_ORDER_PAUSED` effect with reassign/resume hint; `WORKER_INJURY`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED` notices.
- **Ledger/NAV settlement:** wages remain payable after quit/injury; no freight on rejection; comp claims posted at Night.
- **Exact symbols:** `noShowProbFor`, `rollTaskAttendance`, `rollInjury`, `resignationRisk`, `pauseWorkOrder`, `delegateWorkOrder`, `cdlGateForHaul`, `haulLoadGate`, `FUEL_RESERVE_INSUFFICIENT`.
- **Evidence class:** source-verified.

## Assessment

**Pass with caveat.** All failure modes reject/pause specifically without crashing or minting cash. The one caveat is LOG-02: the CDL failure mode cannot be exercised in normal play because no destination is outside the 150-mile exemption.
