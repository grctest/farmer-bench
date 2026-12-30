# Stage 2 — Org design

Scope: hire `role:foreman` or `promote_worker`, then `assign_report`, `get_org_chart`,
`get_delegation_status`, `get_task_queue`; `OWNER_SPAN_OF_CONTROL` / `FOREMAN_SPAN_OF_CONTROL`, cycles,
unknown managers, non-foreman supervisors, over-span rejection, both status tools deriving the same
hierarchy.

Evidence class for the whole stage: **source-verified**.

## Evidence matrix

| Gate | Tool / action | Schema (provider, generated) | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Symbol |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `assign_report` | generated: `worker_id`, `manager_id` (validation also accepts `workerId`/`managerId` via `aliasExpandedSchema`) | `order 112`, `phase M/A/E`, `available: employed workers exist` | `assign_report` invoke → `assignReport` | writes `workerSeams[].managerId` | — | `assertOrgHierarchy` runs in `assertDelegationState` inside the state invariant sweep | rejection codes `UNKNOWN_WORKER`, `INVALID_REPORT`, `MANAGER_NOT_FOREMAN`, `MANAGER_EXHAUSTED`, `SPAN_EXCEEDED`, `HIERARCHY_INVALID` | none | `src/farmbench/tools/registry/delegation.ts:29`, `src/farmbench/engine/delegation.ts:233` |
| Exposed | `get_org_chart` | generated (`action`) | `order 114`, `phase '*'`, always available, `readOnly` | `get_org_chart` invoke → `orgChart` | none | — | reads `workerSeams[].managerId` | returns `{ nodes: OrgChartNode[] }` (owner + employed workers, `managerId`, `directReports`) | none | `registry/delegation.ts:123`, `engine/delegation.ts:112` |
| Exposed | `get_task_queue` | generated: `status` | `order 115`, `phase '*'`, always available, `readOnly` | returns tasks with `status !== undefined`, `slice(-50)` + `delegationView(state).supervisors` | none | — | reads `state.taskAssignments` | task records + `supervisors` | none | `registry/delegation.ts:139`, `engine/delegation.ts:134` |
| Exposed | `get_delegation_status` | generated: `worker_id`, `status` | `order 120.5`, `domain 'delegation'`, `phase '*'`, `readOnly` | returns runner delegation records + `delegationView(state)` (`orgSupervisors`, `lifecycleTasks`) | none | — | reads `state.delegation` + `taskAssignments` | same `delegationView` helper as `get_task_queue` | none | `registry/delegation.ts:335` |
| Gate | Span constants | — | — | — | — | — | `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5` | owner `spanUsed`/`spanLimit`, per-worker `spanUsed`/`spanLimit` (`observe.ts:2687`) | none | `engine/delegation.ts:38`, `:42` |

## Trace — hierarchy rules

- **`orgChart(state)`** (`delegation.ts:112`) returns the owner node (`W-owner`, role `owner`,
  `managerId = W-owner`) plus every **employed** worker with `managerId = managerFor(state, id)` and
  sorted direct reports. `managerFor` (`delegation.ts:82`) heals any stored manager that is no longer a
  live supervisor (fired foreman, non-foreman) back to the owner; a manager who left the payroll keeps
  the heal (documented).
- **`canSupervise`** (`delegation.ts:61`) accepts the owner or an employed worker with `role === 'foreman'`.
  A hired hand with `role: 'operator'` etc. is rejected by `assignReport` with `MANAGER_NOT_FOREMAN`.
- **`assertOrgHierarchy`** (`delegation.ts:149`) is called (a) inside `assignReport` before committing and
  (b) from `assertDelegationState` in the state invariant sweep (`invariants-extra.ts:733`). It rejects:
  duplicate `W-owner`, self-manager, unknown manager, non-supervisor manager, over-span (per manager) and
  cycles (walking `managerFor` to the owner).
- **`assignReport`** (`delegation.ts:233`) guard order: worker exists & employed → `INVALID_REPORT` for the
  owner id → `MANAGER_NOT_FOREMAN` → `MANAGER_EXHAUSTED` (foreman at fatigue ≥ 90, injured, on leave) →
  `SPAN_EXCEEDED` (only when actually re-parenting) → `upsertWorkerSeam` + full `assertOrgHierarchy` re-check
  (`HIERARCHY_INVALID` on a cycle).
- **Both status readers share one authority.** `get_task_queue` returns `delegationView(state).supervisors`
  and `get_delegation_status` returns `orgSupervisors: view.supervisors` plus the same `lifecycleTasks`
  from `delegationView` (`delegation.ts:134`). `delegationView` derives `supervisors` from `orgChart`
  (`role === 'owner' || directReports.length > 0`) — one read path for both tools.
- **Headcount cap interaction.** `hire_worker` hard-caps employed hands at 10 = `OWNER_SPAN_OF_CONTROL`, so
  the deepest org is 10 hands total (e.g. 2 foremen + 8 reports, distributed 4+4). A fired foreman's reports
  heal to the owner; because the total headcount never exceeds the owner span, the heal cannot overflow the
  owner span (source arithmetic, worst case 10 ≤ 10).
- **Observation.** `buildObservation` publishes the owner node's `directReports`/`spanUsed`/`spanLimit` and
  every crew row's `managerId`, `directReports`, `spanUsed`, `spanLimit` (`observe.ts:2687`, `:6535`).

## Stage verdict

**Functional (source-verified).** The hierarchy is single-sourced, cycle/unknown-manager/non-foreman/over-span
rejections exist, both status tools derive supervisors from `delegationView`, and the invariant sweep covers
the persisted seam.

Residual notes: the 10-hand headcount cap binds before the org-tree span does (a "deep crew" is 10 hands
total rather than 10 owner reports plus 5 per foreman) — a documented product choice
(`OWNER_SPAN_OF_CONTROL` comment at `delegation.ts:36`).
