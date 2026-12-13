# Stage 7 — Safety, PPE and health

The Night injury roll covers the foreman like any hired hand, `workerAvailable` removes an injured foreman, and delegated work stays queued rather than silently completing. The roll itself is not exported as a direct seam.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Injury roll | `rollInjury` `labor-system.ts:253-323` (private, called in the labour Night pass) |
| Injury state | `WorkerInjuryState` (`labor.ts:61-65`); `WorkerState.injury` (`labor.ts:94-95`) |
| Availability | `workerAvailable` excludes injury/illness/time off (`labor.ts:465-476`) |
| Binding gates | `availableOperatorIds` (`scheduler/index.ts:1929-1936`); `delegateWorkOrder` `OPERATOR_EXHAUSTED` (`delegation.ts:715-721`); `assign_task` rejection (`tools/registry/labor.ts:1186-1210`) |
| Queued work | a bound order with an injured operator is not completed by the operator; re-delegation is available for queued/proposed orders (`delegation.ts:705-743`) |
| PPE/loader safety | `loaderOperatorSafetyGate` (`labor.ts:663-722`); safety-inspection tools (`tools/registry/labor.ts:2149-2270`) |
| Workers' comp | comp claims for serious injuries (`labor-system.ts:1025-1080`) |
| Recovery | `daysRemaining` decremented at Night (`labor-system.ts:727-750`) |

## Trace

- Public action: Night pass; `delegate_work_order`, `assign_task`, `rest_worker`.
- Handler: `labor-system.ts`; labour/delegation registries.
- Engine mutation: `injury`, `fatigue`, comp-claim accounting.
- Scheduler/Night: injury roll and recovery.
- Persisted state/invariants: `WorkerInjuryState`.
- Observation/alert: `WORKER_INJURY`, comp-claim notices.
- Ledger/NAV: comp premium/claims.
- Evidence: source-verified.

## Findings

- **FOR-03 (Low):** `rollInjury` is module-private (`labor-system.ts:253`), so there is no direct audit/test seam for a deterministic foreman injury; it is reachable only through the Night pass.

## Verdict

**Fully functional.**
