# Stage 5 — Task assignment and review/delegation authority

Field work binds through task specs and delegation, is reviewed by the owner or an authorized foreman, and a rejected binding leaves state unchanged. Foreman allowlist/blocklist interactions are enforced.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Binding qualification | `operatorQualifiedForOperation` (`scheduler/index.ts:287-400`) |
| Delegation | `delegateWorkOrder` (`delegation.ts:686-779`) with the qualification callback |
| Review routing | `verifyTask`: owner unconditional; foreman needs policy (`delegation.ts:294-348`) |
| Foreman allowlist | `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:524-534`) enforced in `assign_task` (`tools/registry/labor.ts:1210-1220`) |
| Foreman blocklist | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (`delegation.ts:541-552`), enforced in delegation (`722-724`) and binding (`scheduler/index.ts:316-321`) |
| Rollback | gates run before mutation; rejected binds leave the order queued and hours unrecorded |
| Failed critical fails closed | `advanceDelegationNight` (`delegation.ts:449-481`) |

## Trace

- Public action: `delegate_work_order`, `verify_task`, `assign_task`.
- Handler/engine: delegation; scheduler.
- Engine mutation: order operator, task review.
- Scheduler/Night: Night review.
- Persisted state/invariants: `workOrders`, `taskAssignments`.
- Observation/alert: task queue, backlog.
- Ledger/NAV: withholding.
- Evidence: source-verified.

## Findings

None specific to field work.

## Verdict

**Fully functional.**
