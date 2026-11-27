# Stage 5 — Task assignment and review/delegation authority

Delegation and review are live for one-off chores and work orders, but there is no parlour task kind and no milker-gated binding, so `delegateWorkOrder`/`verifyTask` cannot route parlour work to a milker.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass (generic tools) / Fail (parlour action) | `delegate_work_order`, `verify_task`, `assign_task` registered; no milking task kind in any schema | source-verified |
| Reachable | Pass (generic) | Tools unlock after first hire (`tools/registry/delegation.ts:36,66`) | source-verified |
| Executed | Partial | `delegateWorkOrder` binds field orders; `assign_task` binds chores; neither binds parlor work | source-verified |
| Effective | Fail | `TASK_KIND_SPECS` and `SPECIALTY_TASK_REQUIREMENTS` have no milking/milker entry | source-verified |
| Observable and recoverable | Pass (generic) | `get_task_queue`/`get_delegation_status` derive from `delegationView` | source-verified |
| Settled and durable | Partial | Chore hours/fatigue/pay settle; rejected parlor binding cannot consume time because none exists | source-verified |
| Repeatable and economical | Partial | Generic chore loop repeats; no parlour loop | source-verified |

**Stage verdict: Not functional (for the milker specialty).**

## Full trace

1. **Public tool/action + exact schema.** `assign_task` (`tools/registry/labor.ts:736`) accepts chore `kind` from the published list (no milking); `delegate_work_order` (`tools/registry/delegation.ts:254-...`); `verify_task` (`delegation.ts:66`). Fallback keys: `assign_task` includes `kind`, `workerId`, `hours`, `instructionText`, `stopRule`, `targetId`; `delegate_work_order` includes `managerId`, `workerId`, `workOrderId`; `verify_task` includes `taskId`, `outcome`, `reviewerId`.
2. **Registration/availability predicate.** `delegationToolEntries` are hidden until a worker exists; `manage_livestock`/`collect` has no worker predicate beyond herd presence.
3. **Handler.** `delegateWorkOrder` (`engine/delegation.ts`, called from `tools/registry/delegation.ts`) checks employed/qualified/rested worker and spend authority; `verifyTask` (`delegation.ts:191-233`) records manager review; `assign_task` calls `planChore` (`task-assignments.ts:673-847`).
4. **Engine mutation.** `planChore` computes hours, fatigue, pay and quality via `gradeTaskWork` and `specialtySkillFactor` (`task-assignments.ts:831-842`); for milk work there is no task kind, so no mutation path exists.
5. **Scheduler/Night caller.** `advanceDelegationNight` (`delegation.ts:237-282`) fails critical unreviewed work closed and calls `advanceStandingDuties` (`:241`); standing duties are `CARE_TASKS` only (`care.ts:19-31`) — no milking. `operatorQualifiedForOperation` (`scheduler/index.ts:239-307`) gates field orders only.
6. **Persisted state + invariants.** `taskAssignments`, `workerSeams`, `instructionAudits` (`state/foundation-seams.ts:338-372`); `assertDelegationState` validates hierarchy and lifecycle.
7. **Observation/alert.** `get_task_queue`, `get_delegation_status` via `delegationView` (`delegation.ts:114-127`); `criticalUnreviewed` in observation (`observe-views.ts:1911-1916`) concerns chore kinds, never parlor work.
8. **Ledger/NAV settlement.** No dairy task settlement exists; milk revenue is booked by collect/sale handlers, not by task review, so a failed review cannot withhold parlor output.
9. **Exact source symbols.** `engine/task-assignments.ts:40-127,404-428,673-847`; `engine/delegation.ts:191-233,237-282,286-309`; `engine/care.ts:19-31`; `engine/scheduler/index.ts:209-307`; `tools/registry/delegation.ts:36,66,254`; `tools/registry/labor.ts:736`.
10. **Evidence class.** Source-verified; runtime not re-probed. Findings MK-01, MK-04.
