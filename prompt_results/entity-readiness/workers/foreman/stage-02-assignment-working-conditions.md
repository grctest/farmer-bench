# Stage 2 — Best and worst assignment and working conditions

Allowed oversight chores are enforceable for a foreman, spray and harvest are blocked on both the delegation and the operator-binding paths, and blocked work is rejected with a specific code. The allowlist and blocklist are two different authorities applied on two different surfaces.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Chore allowlist | `FOREMAN_TASK_ALLOWLIST` `delegation.ts:524-534`; `foremanCanAssign` `536-539` |
| Allowlist enforcement | `assign_task` returns `FOREMAN_NOT_AUTHORISED` when a non-owner manager names a non-allowlisted chore (`tools/registry/labor.ts:1210-1220`) |
| Operation blocklist | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` `delegation.ts:541-552` |
| Blocklist in delegation | `delegateWorkOrder` returns `FOREMAN_NOT_AUTHORISED` (`delegation.ts:722-724`) |
| Blocklist at binding | `operatorQualifiedForOperation` rejects a foreman operator for a blocked operation (`scheduler/index.ts:311-321`) |
| Specific rejection + retry | code plus the order stays `queued`/`proposed`; the owner can bind or delegate it (`delegation.ts:705-743`) |
| Hours/fatigue | `updateWorkerDay` (`labor.ts:171-191`), Night recovery 12 (`labor.ts:336-339`) |
| Availability | `workerAvailable` (`labor.ts:465-476`) |

## Trace

- Public action: `assign_task`, `delegate_work_order`, `activate_work_order`.
- Handler: labour and delegation registries.
- Engine mutation: task assignment / order `operatorId`.
- Scheduler/Night: qualification at binding and each tick.
- Persisted state/invariants: `taskAssignments`, `workOrders`.
- Observation/alert: rejection code; `foremanAllowlist`/`foremanBlockedOperations` in the observation.
- Ledger/NAV: chore pay accrual (hired).
- Evidence: source-verified.

## Findings

- **FOR-02 (Low):** the allowlist is a chore-kind list enforced only in `assign_task`, while the blocklist is a work-order operation list enforced in delegation and binding. The vocabularies do not overlap: a foreman may delegate every operation except spray/harvest, and every chore outside the allowlist is refused. Whether that asymmetry is intended is not stated by one authority.

## Verdict

**Fully functional.** Both gates are real code, not notices, and blocked work is recoverable by the owner.
