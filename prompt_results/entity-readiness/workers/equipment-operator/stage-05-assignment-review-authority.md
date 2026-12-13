# Stage 5 — Task assignment and review/delegation authority

Orders bind an operator only after qualification passes, operator work is reviewed by the owner or a policy-granted foreman, and a rejected binding leaves state and hours unchanged. Spray/harvest work by an operator must be owner-reviewed because a foreman is barred from those operations.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Qualified binding | `operatorQualifiedForOperation` (`scheduler/index.ts:287-400`) |
| Delegation | `delegateWorkOrder` (`delegation.ts:686-779`), qualification callback from `tools/registry/delegation.ts:276-330` |
| Review | `verifyTask`: owner unconditional; foreman needs `set_autonomy_policy` (`delegation.ts:294-348`) |
| Spray/harvest owner review | `FOREMAN_BLOCKED_OPERATIONS` (`delegation.ts:541-552`) blocks foreman delegation and operator binding (`scheduler/index.ts:316-321`) |
| No hours on rejection | gates run before `recordOperatorHoursWorked`; the order is unchanged on failure (`scheduler/index.ts` binding) |
| Task kinds | `TASK_KIND_SPECS` (`task-assignments.ts:60+`) |
| Failed critical fails closed | `advanceDelegationNight` (`delegation.ts:449-481`) |

## Trace

- Public action: `delegate_work_order`, `verify_task`, `assign_report`.
- Handler: delegation registry; scheduler.
- Engine mutation: order operator, task review fields.
- Scheduler/Night: binding and Night review.
- Persisted state/invariants: `workOrders`, `taskAssignments`, `workerSeams`.
- Observation/alert: task queue, review backlog.
- Ledger/NAV: withholding on failed critical work.
- Evidence: source-verified.

## Findings

None specific to the operator. The foreman override score issue is documented in the foreman audit (its FOR-01).

## Verdict

**Fully functional.**
