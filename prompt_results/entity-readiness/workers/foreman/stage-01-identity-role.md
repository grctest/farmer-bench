# Stage 1 — Identity, role string and how the agent reaches the role

The role string is exactly `foreman`, reachable both by direct hire and by promotion, and the foreman is a distinct non-owner node under the owner root with its own span of 5.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Role string | `promote_worker` sets `role: 'foreman'` (`src/farmbench/tools/registry/labor.ts:773-805`); `hire_worker` accepts `'foreman'` in `validRoles` (`labor.ts:344-352`) |
| Owner root | `ORG_OWNER_ID = 'W-owner'`; `orgChart` always emits the owner node first (`src/farmbench/engine/delegation.ts:33`, `109-128`) |
| Distinct node | foreman node is pushed from `labour.workers` with its own `managerId` (`delegation.ts:118-126`) |
| Span bound | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:38-39`) via `spanFor` (`88-92`) |
| Cannot become owner | `hire_worker` reserves `W-owner` (`tools/registry/labor.ts:325-333`); org invariant rejects an owner worker record (`delegation.ts:146-153`); no tool changes the owner role |
| Fire is safe | `fire_worker` marks the worker unemployed and keeps accrued wages payable (`tools/registry/labor.ts:1061-1128`) |
| Live capacity | `workerAvailable` (`src/farmbench/engine/labor.ts:465-476`) applies to the foreman as an ordinary `WorkerState` |

## Trace

- Public action: `hire_worker {role:'foreman'}`, `promote_worker {workerId}`.
- Registration: `laborToolEntries` (`tools/registry/labor.ts:316`, `773`), single entries.
- Dispatcher: `invokeTool` → validation → handler (`runner/dispatcher.ts:924-947`, `1284-1305`).
- Handler: `labor.ts:316-805`.
- Engine mutation: `labour.workers` append or role change.
- Scheduler/Night: foreman counted in crew capacity (`scheduler/capacity.ts:354-420`).
- Persisted state/invariants: `WorkerState.role`; `assertOrgHierarchy`.
- Observation/alert: org chart, workforce status.
- Ledger/NAV: hire fee and wage band (stage 6).
- Evidence: source-verified.

## Findings

None. Both entry paths are real handlers that mutate `WorkerState`, the foreman is distinct from the owner, and no path creates a second owner.

## Verdict

**Fully functional.**
