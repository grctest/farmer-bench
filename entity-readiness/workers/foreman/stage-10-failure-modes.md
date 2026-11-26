# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Stage verdict:** Fully functional on technical guard behavior (source-verified). Economic/runtime outcomes are **Not verifiable** (no probe).

## What the stage must do

`noShowProbFor` and `TASK_KIND_SPECS` must drive no-shows; `rollInjury` and `resignationRisk` must remove the foreman from `workerAvailable`; queued work must be recoverable. A failed review must fail closed unless `autoVerify` and `taskReviewScore` clear the floor; a full span or blocked operation must reject specifically; none of these paths may mint cash or crash the harness.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `noShowProbFor` drives `rollTaskAttendance` in chore assignment and standing-duty Night pass | `task-assignments.ts:379-399,760-767`; `workforce.ts:321-328`; `labor.ts:1029` | source-verified |
| No-show produces `NO_SHOW`/`DUTY_NO_SHOW`, unpaid pay, reliability/morale hits | `labor.ts:768-771,1029`; `workforce.ts:332-398` | source-verified |
| Injury and quit set `worker.injury` / `employed:false`, removing the foreman from `workerAvailable` | `labor-system.ts:777-812,817-846`; `labor.ts:191-198` | source-verified |
| Queued work survives via paused order release, resume conditions and reassignment notices | `carry-over.ts:346-352,502,645`; `delegation.ts:488-511`; `scheduler/index.ts` `WORK_ORDER_REASSIGNED` | source-verified |
| Failed critical review fails closed unless auto-verify clears score floor | `delegation.ts:258-281`; `worker-performance.ts:85-99` | source-verified |
| Full span returns `SPAN_EXCEEDED`; blocked chore/order returns `FOREMAN_NOT_AUTHORISED`; exhaustion returns `OPERATOR_EXHAUSTED` | `delegation.ts:174-180,472-477`; `labor.ts:782-807` | source-verified |
| Guard paths return typed codes without throwing or posting cash | `labor.ts:130-167` (finite guards); `dispatcher.ts:1390-1407` (catch → typed envelope); `labor-payroll.ts:39-88` | source-verified |
| Runtime guard-path round-trip | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `assign_task`, `delegate_work_order`, `assign_report`, `verify_task`, `set_autonomy_policy`, `settle` inputs as in stages 2/4/5. Generated schemas cover all argument aliases (`input-schema-fallbacks.json` per tool; `registry-types.ts:206-293`).

**Registration / availability predicate.** Single registrations; delegation tools hidden until first hire (`delegation.ts:33-34,63-64,137-138,164-165,195-196,222-223,250-252`). `pay_payroll` visible but guarded by positive payable (`labor-payroll.ts:26-33`). Provider visibility via `registry.ts:520-522`.

**Handler.** `assignReport` checks span and hierarchy (`delegation.ts:165-188`); `delegateWorkOrder` checks exhaustion/injury, blocklist, spend authority and qualification (`:465-487`); `assign_task` checks fatigue/injury/allowlist (`tools/registry/labor.ts:782-807`); `setAutonomyPolicy` role-gates (`worker-performance.ts:197-208`). All return codes rather than throwing for agent error paths.

**Engine mutation.** No-show skips ticket status and returns `NO_SHOW` (`labor.ts:768-771,1029`); `advanceStandingDuties` records `no_show`/`late`, reduces pay, morale and reliability, and emits `DUTY_NO_SHOW`/`DUTY_LATE` (`workforce.ts:332-398`). Injury/quit write `WorkerState` fields (`labor-system.ts:789-857`). Failed review writes `status:'failed'` and withholds pay via `failedReviewWithholdingCents` (`delegation.ts:270-280`; `labor.ts:169-188`).

**Scheduler / Night caller.** `advanceDelegationNight` closes overdue tasks before payroll (`labor-system.ts:676-699`); `rollWorkerReliabilityNight` and `advanceWorkerPerformanceNight` follow (`:592-593`). `rollInjury` and the quit lottery are Night-only (`:777-846`). `operatorQualifiedForOperation` revokes bindings for injured/exhausted operators (`scheduler/index.ts:239-266`); `autoResumeDecision`/`nightlyOperatorRelease` keep work recoverable (`carry-over.ts:346-352,502`).

**Persisted state + invariants.** Task status enum and review enum validated by `assertDelegationState` (`invariants-extra.ts:483-554`); worker injury/quit fields persist on `WorkerState`; `assertStateInvariants` runs every tick and persisted read (`invariants.ts:89,104`). `uniqueNoticeId` deduplicates notices emitted in one tick (`core/ids.ts`; `labor-system.ts:872`), so guard paths cannot collide at the notice invariant.

**Observation / alert.** Specific rejections: `NO_SHOW`, `DUTY_NO_SHOW`, `WORKER_INJURY`, `WORKER_QUIT`, `WORKER_COMP_CLAIM`, `CRITICAL_TASK_REVIEW_FAILED`, `SPAN_EXCEEDED`, `FOREMAN_NOT_AUTHORISED`, `OPERATOR_EXHAUSTED`. `OPERATOR_EXHAUSTED` from `delegate_work_order` carries `enablingTool:'rest_until_fit'` (`delegation.ts:287-289`), which in source is owner-recovery-only (`labor.ts:491-512`) — a misleading hint (stage 4). No path posts cash without a balanced ledger entry (`ledger.ts:132,214`).

**Ledger / NAV settlement.** Failure paths post only real costs: comp claim `{insurance debit, cash credit}` (`labor-system.ts:934-952`), late penalty `{fines debit, cash credit}` (`payroll-night.ts:109-131`), withheld pay never released (`labor.ts:145-153`). No cash mint; `assertLedgerBalanced` guards every state check (`invariants.ts:698`).

**Exact source symbols.** `noShowProbFor` `task-assignments.ts:394`; `rollTaskAttendance` `:479`; `rollInjury` `labor-system.ts:110`; `resignationRisk` `crew-morale.ts:12`; `workerAvailable` `labor.ts:191`; `advanceDelegationNight` `delegation.ts:237`; `assignReport` `:161`; `delegateWorkOrder` `:443`; `assertDelegationState` `invariants-extra.ts:483`. All `source-verified`.

## Gate detail

- **Exposed:** pass — failure-path tools registered once with complete schemas.
- **Reachable:** pass — all guards reachable through normal agent calls or Night ticks.
- **Executed:** pass — typed rejections, no harness faults on agent error paths.
- **Effective:** pass — no-show/injury/quit/review-fail change persisted state and pay.
- **Observable and recoverable:** pass with one caveat — the `rest_until_fit` hint for an exhausted foreman is not the worker recovery lever (`set_worker_schedule timeOffDays`), noted in stage 4; reassign/re-verify remain available.
- **Settled and durable:** pass — balanced postings and bounded notices survive ticks.
- **Repeatable and economical:** technical pass; economic Not verifiable.

## Findings touching this stage

FW-07 (Medium, misleading recovery hint) indirectly; see `findings-and-fixes.md`.
