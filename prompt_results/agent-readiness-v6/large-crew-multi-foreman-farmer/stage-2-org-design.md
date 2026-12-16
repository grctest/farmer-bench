# Stage 2 - Org design

Goal: hire/promote foremen, assign reports, read the org chart and delegation status, respect spans and reject cycles/unknown managers/non-foreman supervisors.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, `promote_worker` | committed-artifact |
| Reachable | pass | delegation tools appear after the first employed worker | committed-artifact |
| Executed | pass | `assignReport` writes the worker seam `managerId`; `orgChart` reads it | committed-artifact |
| Effective | pass | `assertOrgHierarchy` rejects cycles, unknown managers, non-foreman supervisors and over-span; spans are `OWNER_SPAN_OF_CONTROL = 10` and `FOREMAN_SPAN_OF_CONTROL = 5` | source-verified (`src/farmbench/engine/delegation.ts:34-41,89-195`) |
| Observable / recoverable | pass | both status tools derive from `delegationView`, so the hierarchy is consistent; `spanLimit`/`foremanAllowlist` published | committed-artifact |
| Settled / durable | pass | org state persists on worker seams and survives the invariant hub | committed-artifact |

## Trace

- Tools: `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, `promote_worker`.
- Owner symbols: `src/farmbench/engine/delegation.ts#orgChart`, `#assertOrgHierarchy`, `#assignReport`, `#delegationView`; `src/farmbench/tools/registry/delegation.ts#delegationToolEntries`.
- Invariants: `assertDelegationState` in `invariants-extra.ts`.
- Ledger/NAV: none.

## Findings

None.
