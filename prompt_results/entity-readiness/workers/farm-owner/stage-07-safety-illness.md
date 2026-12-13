# Stage 7 — Worker safety and illness

Injuries and seeded illnesses make hired hands unavailable, preserve queued work and allow reassignment to another qualified hand. Owner injury/illness is out of scope and not modelled.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Injury roll | `rollInjury` `labor-system.ts:253-323` (hired workers only; owner branch returns before it) | source-verified |
| Illness roll | `rollWorkerIllness` `labor-system.ts:324-356` (`WORKER_ILLNESS_DAILY_RISK`, min/duration days) | source-verified |
| Recovery | injury/illness `daysRemaining` decremented at Night (`labor-system.ts:727-750`) | source-verified |
| Availability | `workerAvailable` excludes injury, illness, time off and fatigue ≥ 90 (`labor.ts:465-476`) | source-verified |
| Dispatch filter | `availableOperatorIds` filters `workerAvailable` (`scheduler/index.ts:1929-1936`) | source-verified |
| Delegate rejection | `delegateWorkOrder` returns `OPERATOR_EXHAUSTED` for fatigue/injury/illness (`delegation.ts:715-721`) | source-verified |
| Chore rejection | `assign_task` rejects injury/illness with `OPERATOR_EXHAUSTED` and `rest_worker` ( `tools/registry/labor.ts:1186-1210`) | source-verified |
| Reassignment | the queued order keeps `operatorId` until re-delegated through `delegate_work_order`; `rest_worker` books leave (`tools/registry/labor.ts:830`) | source-verified |
| PPE/safety | `loaderOperatorSafetyGate` (`labor.ts:663-722`); safety-inspection tools (`tools/registry/labor.ts:2149-2270`) | source-verified |
| Owner exclusion | owner has no injury/illness fields; wellbeing is the only workload state (`state/types.ts` wellbeing) | source-verified |

## Trace

- Public action: Night pass; `assign_task`, `delegate_work_order`, `rest_worker`, safety inspections.
- Handler: `labor-system.ts`; `tools/registry/labor.ts`.
- Engine mutation: `worker.injury`, `worker.illness`, `timeOffDays`.
- Scheduler/Night: `rollInjury`/`rollWorkerIllness`, recovery, notices.
- Persisted state/invariants: `WorkerState.injury/illness`, `WorkerInjuryState`.
- Observation/alert: `WORKER_INJURY`, comp-claim notices, workforce status.
- Ledger/NAV: workers-comp premium/claims for hired hands.
- Evidence: source-verified.

## Findings

None specific to this stage. The owner's exemption from injury/illness is by scope design, not a defect.

## Verdict

**Fully functional.**
