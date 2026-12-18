# Stage 7 - Worker safety and illness

Verdict: **Pass (source-supported)** for hired hands; runtime not re-probed. The owner is deliberately outside injury/illness (out of scope per the prompt).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| Injuries make a hand unavailable | source-verified | `labor.ts#workerAvailable` (499-510): `injury === undefined` is required; `labor-system.ts#rollInjury` (245-309) assigns `WorkerInjuryState`; the order re-check pauses the bound operator (`scheduler/index.ts` 938-961 via `operatorQualifiedForOperation` -> `workerAvailable`) | Holds. |
| Seeded temporary illness makes a hand unavailable and recovers | source-verified | `labor-system.ts#rollWorkerIllness` (316-348) draws `WORKER_ILLNESS_DAILY_RISK = 0.003` on the `labor` stream; decrement at Night (720-727); `workerAvailable` excludes illness | Holds. |
| Queued work is preserved and can be reassigned | source-verified | Paused orders keep their record and resume conditions (`scheduler/carry-over.ts`); `delegation.ts#delegateWorkOrder` refuses injured/ill hands (852-858 `OPERATOR_EXHAUSTED`) and accepts another qualified hand (isQualified -> `operatorQualifiedForOperation`); `WORK_ORDER_REASSIGNED` notice (1410-1415) | Holds. |
| PPE and safety checks affect worker risk | source-verified | `rollInjury` reads `ppeStatus(state).factor` (262), `isSafetyCertified` (261), `ergonomicInjuryRate`/`safetyIncidentRate` (264-288) with fatigue and heat; `labour-compliance.ts#buyPPE`/`ppeHazardFactor`; `store`/`buy` tools | Holds. |
| Recovery restores availability | source-verified | Injury/illness `daysRemaining` decremented at Night (713-727); `workerAvailable` becomes true again; notices `WORKER_INJURY` (841-848) and `WORKER_ILLNESS` (867-875) | Holds. |
| Approved time off is respected | source-verified | `workerAvailable` 504-506; Night branch 728-753 decrements `timeOffDays`, sheds 12 fatigue, +5 morale | Holds. |
| The owner is never injured or ill | source-verified | The owner early return in `labor-system.ts` (695-708) precedes all injury/illness logic; no owner health seam exists | Holds by design (owner health out of scope). |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `rest_worker` (`registry/labor.ts` 817-866), `set_workers_comp` (`labor-payroll.ts` 224-282), `buy_ppe` (`labour-compliance`), `get_worker_exposure` | Worker-targeted only | Exposed |
| Availability predicate | `workerAvailable`, `workerWithinDailyShiftCap`, `operatorQualifiedForOperation` | Injured/ill hands filtered | Executed |
| Handler | `assign_task` refuses injured/ill (1182-1195); `delegate_work_order` refuses (852-858); activation refuses (337-348) | Several consistent gates | Executed |
| Engine mutation | `worker.injury`, `worker.illness`, `daysRemaining`, comp claims | Persisted | Executed |
| Scheduler/Night caller | `createLaborSystem` Night roll and recovery; comp claims post to insurance/cash (1017-1060) | Real settlement | Executed |
| Persisted state/invariants | `invariants-foundation.ts` bounds worker illness durations; `assertWithholdingReconciled` | Durable | Holds |
| Observation | `readiness.crew` (role, skill, fatigue, certs), notices | Visible | Observable |
| Ledger/NAV | comp claim posts `insurance` debit / `cash` credit; wages remain payable | Priced | Settled |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

None at High/Medium. Notice hygiene (Low, folded into OWN-12/OWN-15): `WORKER_INJURY` and `WORKER_ILLNESS` notices carry no `enablingTool`, unlike most rejection paths, even though `rest_worker`/`delegate_work_order` are the recovery tools.
