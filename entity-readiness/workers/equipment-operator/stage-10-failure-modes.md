# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Stage verdict: Partially functional.** Gate rejections are specific and non-destructive, injury/quit/failed-review remove availability or pay, but no-show never applies to work-order operators and the advertised exhaustion recovery tool is unavailable to hired hands.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| `OPERATOR_EXHAUSTED`, `NOT_CERTIFIED`, `INSUFFICIENT_SKILL`, `REGULATORY_BLOCK` are specific codes | `tools/tool-codes.ts:239,302,318,561-562`; `registry-work-order-activation.ts:199-309` | source-verified | Observable pass |
| Rejections return original state (no hour/cash consumption) | `registry-work-order-activation.ts:100-310`; `delegation.ts:454-487` | source-verified | Recoverable pass |
| Injury removes availability; quit sets `employed=false` | `labor.ts#workerAvailable:191-198`; `labor-system.ts:727-845` | source-verified | Effective pass |
| Failed review withholds pay, offers `verify_task` | `labor.ts#settleWorkerPay:156-165`; `labor-system.ts:869-884` | source-verified | Recoverable pass |
| No-show driven by 0–0.4 probability | `task-assignments.ts#rollTaskAttendance:479-515`; callers `planChore:760`, `advanceStandingDuties:321` | source-verified | EO-03 |
| Exhausted operator recovery surfaces `rest_until_fit` | `tools/registry/delegation.ts:287-289`; `tools/registry/labor.ts:491-512` | source-verified | EO-04 |
| Paused `operator_exhausted` alert has no enabling tool | `observe-views.ts:2093-2108` | source-verified | EO-04 |

## Full end-to-end trace

**Public tool / action + exact schema.** `activate_work_order`, `delegate_work_order`, `verify_task`, `assign_task`, `hire_worker`, `resume_work_order`, `get_work_order_resume`, `get_observation`. Codes are validated at dispatch via `isKnownToolCode` (`src/farmbench/runner/dispatcher.ts:1408-1421`) and mapped to agent status by `toolStatusForCode`.

**Registration / availability predicate.** All entries registered once (`registry.ts:113-193`); `resume_work_order` requires a paused order; `delegate_work_order` requires an employed worker. No duplicate/shadow registration detected.

**Handler.** Activation gate chain (`registry-work-order-activation.ts:100-372`) returns the original `state` on every failure. `delegateWorkOrder` (`delegation.ts:443-512`) returns `OPERATOR_EXHAUSTED`, `APPROVAL_REQUIRED`, `FOREMAN_NOT_AUTHORISED`, `OPERATOR_NOT_QUALIFIED` without mutation. `payrollPenaltyNight` charges late fines incrementally (`finance/payroll-night.ts:97-158`).

**Engine mutation.** Successful recovery paths mutate state: `verify_task` releases withheld pay at next settlement; `repair_machine` resumes machine-bound orders; `resume_work_order` re-validates gates via `observedConditionsForOrder` (`scheduler/index.ts:336-359`). No failure path mints cash; wage withholdings are bounded by `accrued` (`labor.ts:133-137`).

**Scheduler / Night caller.** Night injury/quit rolls (`labor-system.ts:763-845`), `advanceDelegationNight` fails critical unreviewed tasks (`delegation.ts:237-283`), and carry-over auto-cancel/overdue bumps run in `createSchedulerSystem` (`scheduler/index.ts:1397-1462`).

**Persisted state + invariants.** `WorkerState.injury/resignedDay/fatigue`, `workOrders[].status/pausedReason`, `workerSeams.noShowProb`, `labour.wagesPayableCents`; invariants check ledger balance and bounded seams.

**Observation / alert.** `WORKER_INJURY`, `WORKER_QUIT`, `PAYROLL_NOW`, `PAYROLL_LATE_PENALTY`, `CRITICAL_TASK_REVIEW_FAILED`, `WORK_ORDER_PAUSED` notices; alerts name the exact paused reason but not the next tool for operator exhaustion (`observe-views.ts:2063-2108`).

**Ledger / NAV settlement.** Payroll late penalty posts `fines`/`cash` once per day increment (`finance/payroll-night.ts:105-131`); comp claim posts employer share; unpaid wages remain off the NAV liability list (EO-02).

**Exact source symbols.** `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES:239-318`; `registry-work-order-activation.ts#activateWorkOrder:100-310`; `delegation.ts#delegateWorkOrder:443`; `labor.ts#workerAvailable:191`, `#settleWorkerPay:125`; `labor-system.ts#rollInjury:110`, quit roll `:817-845`; `observe-views.ts#buildAlerts:2044`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

EO-02 (High), EO-03 (High), EO-04 (Medium). See `findings-and-fixes.md`.
