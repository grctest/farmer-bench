# Stage 3 - Executed

**Gate:** dispatcher validation/normalization/idempotency route to the real handler; work orders bind qualified resources; scheduler and Night run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Foreman can supervise | `canSupervise` accepts role `foreman` (`src/farmbench/engine/delegation.ts:50-60`) | source-verified |
| Span enforced on assignment | `assertOrgHierarchy` rejects `exceeds span of control` (`delegation.ts:190-230`) | source-verified |
| Blocked operations enforced at binding | `foremanCanAssignOrder` shared by delegation handler and `operatorQualifiedForOperation` (`scheduler/index.ts:303-305`; `delegation.ts:686-688`) | source-verified |
| Allowlist enforced | `foremanCanAssign` (`delegation.ts:672-675`) used by chore re-delegation (`src/farmbench/tools/registry/labor.ts:1204`) | source-verified |
| Review executes | `verifyTask` mutates `taskAssignments[].reviewState` (`delegation.ts:266-400`) | source-verified |
| Night review runs | `advanceDelegationNight` called from the labour Night pass (`labor-system.ts`; `lat.md/scheduler.md`) | source-verified |

## Trace

- Public tool/action: `assign_report`, `delegate_work_order`, `verify_task`, `assign_task`.
- Registry entry: delegation and labor entries.
- Schema: worker/task ids, outcome.
- Availability predicate: employed worker.
- Handler: delegation handlers.
- Engine mutation: `workerSeams[].managerId`, task review fields.
- Scheduler/Night caller: `createSchedulerSystem`, `advanceDelegationNight`.
- Persisted state/invariants: task assignments, worker seams.
- Observation/alert: `WORK_ORDER_REASSIGNED`, `NOT_TASK_MANAGER`.
- Ledger/NAV settlement: none at this stage.
- Exact source symbols: `verifyTask`, `delegateWorkOrder`, `foremanCanAssignOrder`.
- Evidence class: source-verified.

## Assessment

Pass with caveat: enforcement is shared with the scheduler, so blocked spray/harvest cannot be bypassed through a second path; the caveat is the unreachable critical override (stage 4).
