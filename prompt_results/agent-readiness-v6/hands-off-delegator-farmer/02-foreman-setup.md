# Stage 2 - Foreman setup

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** A foreman must be an employed worker with role
`foreman`; `assign_report` validates the manager, enforces span, rejects
cycles and persists the manager seam only after the hierarchy re-validates.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `hire_worker role=foreman` | labor entry, M/A/E | `hire_worker` | worker record | - | role | - | hiring cost | `tools/registry/labor.ts:316-768` | source-verified |
| Exposed | `promote_worker` | order 47.1, M/A/E | labor entry | role -> foreman | - | role | `canSupervise` | - | `labor.ts:770-826` | source-verified |
| Exposed | `assign_report` | order 112, M/A/E, gated on hire | delegation entry | manager seam | - | `workerSeams.managerId` | - | - | `tools/registry/delegation.ts:29-66`; `engine/delegation.ts:184-214` | source-verified |
| Executed | supervisor check | - | `canSupervise` | - | - | employed + foreman or owner | `MANAGER_NOT_FOREMAN` | - | `delegation.ts:58-66` | source-verified |
| Executed | span | - | `spanFor` | - | - | owner 10, foreman 5 | `SPAN_EXCEEDED` | - | `delegation.ts:36-39, 89-92, 200-206` | source-verified |
| Executed | cycle/validity | - | `assertOrgHierarchy` | throws -> `HIERARCHY_INVALID` | - | no self-manage, no cycle, no non-foreman manager | - | - | `delegation.ts:146-181, 208-213` | source-verified |
| Observable | availability | - | `supervisorAvailable` | - | - | rested/not injured | `MANAGER_EXHAUSTED` + `set_worker_schedule` | - | `delegation.ts:68-75`; `delegation.ts:60-63` | source-verified |

## Trace

- `canSupervise` is true only for `W-owner` or an employed worker whose role
  is `foreman` (`delegation.ts:58-66`). A role string on a non-employed or
  non-foreman hand cannot make it a manager.
- `assignReport` requires an employed report (not the owner), a valid
  supervisor, an available supervisor, and span room, then writes the seam
  and re-runs `assertOrgHierarchy`; any failure returns a code and leaves
  state unchanged (`delegation.ts:184-214`).
- `assertOrgHierarchy` rejects a duplicate owner id, self-management, an
  unknown manager, a non-supervisor manager, over-span, and cycles
  (`delegation.ts:146-181`). The invariant hub calls the same assertion.
- `promote_worker` flips an employed hand to `foreman`; `hire_worker` accepts
  the foreman role directly (`labor.ts:344-351, 770-826`).

No finding: the caller label alone cannot create a supervisor.
