# Stage 2 — Best and worst assignments, working conditions

**Stage verdict:** Partially functional. Allowlist and blocklist are enforced at the two dispatcher handlers with specific rejection codes and a retry path; they are absent from the scheduler binding layer (FW-04).

## What the stage must do

The best assignments are the allowlisted oversight chores plus review of delegated work; spray and harvest are blocked operations. Both lists must be enforced in the scheduler and `delegateWorkOrder` (not merely described in notices), a blocked assignment must be rejected with a specific code and a retry path, and hours/fatigue must still accrue through `updateWorkerDay`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `FOREMAN_TASK_ALLOWLIST` is thePublished nine-kind set | `engine/delegation.ts:286-296` | source-verified |
| `foremanCanAssign` is live in `assign_task`; blocked kind returns `FOREMAN_NOT_AUTHORISED` with `{managerId,kind}` and an owner-manager retry | `engine/delegation.ts:299-301`; `tools/registry/labor.ts:796-807` | source-verified |
| `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` is live in `delegateWorkOrder` with `FOREMAN_NOT_AUTHORISED` | `engine/delegation.ts:304-309,475-477` | source-verified |
| Scheduler binding does **not** consult either list; spray/harvest qualification is certification/skill/spend only | `engine/scheduler/index.ts:239-307` (no role/allowlist reference) | source-verified |
| Chore hours, fatigue, pay and morale accrue through `planChore` and `updateWorkerDay` | `tools/registry/labor.ts:821-853,960-970`; `engine/task-assignments.ts:673-847`; `engine/labor.ts:82-102` | source-verified |
| Fatigue <90 / injury gate on assignment via `workerAvailable`, `OPERATOR_EXHAUSTED` | `tools/registry/labor.ts:782-795`; `engine/labor.ts:191-198` | source-verified |
| Runtime rejection/retry round-trip | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `assign_task` (domain `labor`, action `assign`, phase `M/A/E`, `tools/registry/labor.ts:726-737`): generated closed schema admits `kind`/`task`, `workerId`/`worker_id`/`operatorId`/`operator_id`, `hours`/`duration`, `instructionText`/`instruction`, `targetId`/`target_id`/`herdId`/`fieldId`, `stopRule`, `managerId`/`manager_id`, `escalationContact` (`input-schema-fallbacks.json` `assign_task`). `delegate_work_order` (domain `labor`, action `delegate_work_order`, `tools/registry/delegation.ts:244-252`): generated schema admits `workOrderId`/`work_order_id`, `workerId`/`worker_id`, `managerId`/`manager_id`. Dry-run wrapping applies to the `labor` domain (`tools/registry.ts:198-214,386-391`).

**Registration / availability predicate.** Both registered once. `assign_task.available = externalLaborAllowed && an employed worker exists` (`labor.ts:732-734`); `delegate_work_order.available = externalLaborAllowed && an employed worker exists` (`delegation.ts:250-252`). `providerVisibleTools`/`exportToolSchemas` include both (`registry.ts:520-522,586-599`); `NO_CREW` is emitted for employed-gated tools when no hand exists (`dispatcher.ts:1111-1131`).

**Handler.** `assign_task` validates kind (`labor.ts:739-764`), worker employment/fatigue/injury (`:765-795`), manager supervision (`:796-800`), then foreman allowlist (`:801-807`). `delegate_work_order` calls `delegateWorkOrder(state, orderId, workerId, managerId, operatorQualifiedForOperation)` (`delegation.ts:255-268`).

**Engine mutation.** `assign_task` builds a `taskAssignments` row with `assignedBy:'foreman'|'owner'`, `managerId`, `progressHours`/`wastedHours`, `workQuality`, `hours` and an audit id (`labor.ts:858-944`); it updates worker fatigue/pay/morale (`:960-970`). `delegateWorkOrder` rewrites the work order's `operatorId` (and `proposed → queued`) and appends a `WORK_ORDER_DELEGATED` notice (`delegation.ts:488-511`).

**Scheduler / Night caller.** `operatorQualifiedForOperation` enforces rest, skill ≥ 0.5, specialty match, spend authority and (for spray) both `sprayer_applicator` + `wps_handler` certs (`scheduler/index.ts:239-307`); it never reads `FOREMAN_BLOCKED_OPERATIONS` (FW-04). Night `advanceDelegationNight` closes overdue critical chores (`delegation.ts:237-283`; called at `labor-system.ts:591,678,1070`). Chore fatigue/pay are also advanced by `updateWorkerDay` on Night (`labor-system.ts:734-740`).

**Persisted state + invariants.** Tasks on `state.taskAssignments` validated by `assertDelegationState` (`state/invariants-extra.ts:483-554`: status enum, review state, non-negative hours, `progressHours ≤ requiredHours`), invoked from `assertStateInvariants` (`state/invariants.ts:89,104`). Work-order binding validated by the hub's bound machine/operator uniqueness sweep (`invariants.ts:11`). All pass source review.

**Observation / alert.** Rejections carry `reason` plus `enablingTool` for `UNKNOWN_WORK_ORDER → get_work_orders`, `WORK_ORDER_NOT_QUEUED → activate_work_order`, `OPERATOR_EXHAUSTED → rest_until_fit` (`delegation.ts:278-289`). `get_org_chart` description states foremen may only re-delegate allowlisted chores (`delegation.ts:95`); the allowlist itself is not in `buildObservation` (FW-05).

**Ledger / NAV settlement.** Chore pay accrues to `payAccruedCents` (`labor.ts:968`) and settles Nightly to `wagesPayableCents` (`labor-system.ts:861-869`); no cash mints at assignment. Delegation has no direct ledger post; `delegatedJobCostCents`/`withinSpendAuthority` bound cash exposure (`workforce.ts:62-76,491-502`). `postLedgerEntry` single writer (`ledger.ts:132`).

**Exact source symbols.** `FOREMAN_TASK_ALLOWLIST` `delegation.ts:286`; `foremanCanAssign` `:299`; `FOREMAN_BLOCKED_OPERATIONS` `:304`; `foremanCanAssignOrder` `:307`; `delegateWorkOrder` `:443`; `assign_task` handler `tools/registry/labor.ts:728`; `operatorQualifiedForOperation` `scheduler/index.ts:239`; `planChore` `task-assignments.ts:673`; `updateWorkerDay` `labor.ts:82`; `assertDelegationState` `invariants-extra.ts:483`. All `source-verified`.

## Gate detail

- **Exposed:** pass — one entry each, complete generated schemas with aliases.
- **Reachable:** pass — gated on an employed hand and external labor; owner-manager path always available as retry.
- **Executed:** pass — validation/normalization route to real handlers; real `taskAssignments`/work-order mutation.
- **Effective:** partial — allowlist/blocklist effective at handlers only; scheduler can bind a certified foreman to spray/harvest when the owner is the manager (FW-04).
- **Observable and recoverable:** partial — specific codes and enabling tools present; allowlist/blocklist not in observation (FW-05).
- **Settled and durable:** pass — task/work-order state invariant-checked; pay accrues once.
- **Repeatable and economical:** technical pass; economic Not verifiable (no probe, no foreman-specific margin).

## Findings touching this stage

FW-04 (Medium), FW-05 (Medium), FW-01 (High, chore effects). See `findings-and-fixes.md`.
