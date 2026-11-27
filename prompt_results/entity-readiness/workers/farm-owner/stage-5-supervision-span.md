# Stage 5 — Task assignment, supervision, and span of control

Verdict: **Partially functional**. Owner is the non-replaceable root, foreman span is strictly smaller, and `SPAN_EXCEEDED` is a real rejection. However, `hire_worker` accepts a caller-supplied `workerId: 'W-owner'`, creating a second owner identity that fails the hierarchy invariant at the next validated tick.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `assign_report` `{action, workerId, managerId}`; `verify_task` `{action, outcome, reviewerId, taskId}`; `delegate_work_order` `{action, managerId, workerId, workOrderId}`; `assign_task` schema includes `workerId`, `hours`, `instructionText`. | `tools/registry/delegation.ts:25-294`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | All write-side delegation tools gated on `state.labour?.workers.some(employed)`; `get_org_chart`/`get_task_queue` always available; `get_delegation_status` duplicated between two groups but filtered once at assembly. | `tools/registry/delegation.ts:33-34`, `:63-64`, `:250-252`; `tools/registry.ts:187-189`, `:432-441` | source-verified |
| Handler | `assignReport` checks `canSupervise`, forbids owner as report, enforces `spanFor`; `verifyTask` records manager review; `delegateWorkOrder` requires an employed qualified hand. | `engine/delegation.ts:160-188`, `:190-234`, `:442-511` | source-verified |
| Engine mutation | Standing manager written to worker seam via `upsertWorkerSeam`; task status/reviewState persisted; work order `operatorId` set to delegated hand. | `engine/delegation.ts:181`, `:221-233`, `:488-510` | source-verified |
| Scheduler/Night caller | `advanceDelegationNight` closes overdue critical tasks; owner may always review (`reviewerId === ORG_OWNER_ID` bypasses manager restriction); auto-verify requires `managerId !== ORG_OWNER_ID`. | `engine/delegation.ts:237-283`; `engine/labor-system.ts:582-614`, `:676-695` | source-verified |
| Persisted state + invariants | `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5`; `assertOrgHierarchy` rejects self-manager, unknown manager, non-supervisor, over-span and cycles. | `engine/delegation.ts:29-35`, `:129-158`; `engine/state/invariants-extra.ts:483-484` | source-verified |
| Observation / alert | `orgChart`, `delegationView`, `get_task_queue` share one view; `SPAN_EXCEEDED`, `MANAGER_NOT_FOREMAN`, `FOREMAN_NOT_AUTHORISED`, `APPROVAL_REQUIRED` are specific codes. | `engine/delegation.ts:114-127`; `tools/registry/delegation.ts:275-291` | source-verified |
| Ledger / NAV settlement | Delegated job cost bounded by `withinSpendAuthority`; no owner supervision wage. | `engine/delegation.ts:478-481`; `engine/workforce.ts` | source-verified |

## Critical defect (FO-01)

`hire_worker` (`tools/registry/labor.ts:94-430`) takes `workerId` from caller input at `:325` with no reserved-id check. Its duplicate guard at `:338-342` compares only against `existing = state.labour?.workers` (hired workers). On the opening farm `state.labour === undefined`, so `hire_worker({workerId: 'W-owner'})` inserts a hired `WorkerState` whose id equals `ORG_OWNER_ID` (`engine/delegation.ts:29`). Consequences, all source-derived:

1. `orgChart` (`engine/delegation.ts:91-112`) emits both the synthetic owner node and a `role: operator` node with `workerId === 'W-owner'`.
2. `managerFor('W-owner')` returns `ORG_OWNER_ID` (`:63-70`), so the fake worker node has `managerId === workerId`; `assertOrgHierarchy` throws `worker W-owner manages itself` (`:134-136`) at the next validated tick (`engine/facade.ts:305-311`), a harness-level invariant failure.
3. `capacityResourcesForState` counts the fake hand as payroll crew (`engine/scheduler/capacity.ts:84-102`), and `settleWorkerPay` pays it a wage (`engine/labor-system.ts:865-885`) — a cash wage attributed to the owner.

Guardrails that work: `promote_worker` rejects `workerId === ORG_OWNER_ID` (`tools/registry/labor.ts:450`), `fire_worker` rejects the owner id (`:700`), `assignReport` rejects owner as a report (`engine/delegation.ts:170`). None of these prevent the initial collision because they only see hired-worker lookup or come after insertion.

## Gate assessment

- **Exposed / Reachable / Executed / Effective / Observable / Settled** — pass for normal crews.
- **Settled / durable** — **fail** in the collision path: persisted state violates the org invariant at the next tick.
- **Repeatable / economical** — not probed; guard-path failure is source-derived, not runtime-probed.

Finding: **FO-01** (Critical). Secondary: headcount cap `>= 10` is hard-coded at `tools/registry/labor.ts:104` rather than derived from `OWNER_SPAN_OF_CONTROL` (Low, folded into FO-01's fix).
