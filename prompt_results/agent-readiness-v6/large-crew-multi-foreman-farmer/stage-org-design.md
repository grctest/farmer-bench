# Stage 2 — Org design

Tools: `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, `promote_worker`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `delegationToolEntries` at `tools/registry/delegation.ts:25`; `assign_report` order 112, `get_org_chart` 114, `get_task_queue` 115, `get_delegation_status` 120.5 |
| Reachable | PASS | `available` requires an employed worker (`delegation.ts:33-34`) |
| Executed | PASS (source) | `assignReport` (`engine/delegation.ts:183`) → `upsertWorkerSeam` + `assertOrgHierarchy` |
| Effective | PASS | Span limits `OWNER_SPAN_OF_CONTROL = 10` (`:35`), `FOREMAN_SPAN_OF_CONTROL = 5` (`:38`) |
| Observable | PASS | `orgChart` (`:108`), `delegationView` (`:130`) |
| Settled/durable | PASS | `assertOrgHierarchy` (`:145`) rejects cycles, unknown managers, non-foreman supervisors, over-span |
| Repeatable/economical | PARTIAL | Status views truncate to last 50 tasks (see finding CRE-L1) |

## Trace
- Tool/schema: `assign_report` accepts `workerId`/`worker_id` and `managerId`/`manager_id` aliases (`registry/delegation.ts:39-44`).
- Registration/availability: single entry per tool; delegation tools hidden until first hire.
- Handler: `assignReport` returns `UNKNOWN_WORKER`, `INVALID_REPORT`, `MANAGER_NOT_FOREMAN`, `MANAGER_EXHAUSTED`, `SPAN_EXCEEDED`, `HIERARCHY_INVALID` (`delegation.ts:191-211`).
- Engine mutation: worker seam managerId update.
- Scheduler/Night caller: `advanceDelegationNight` (`delegation.ts:420`).
- Persisted state/invariants: `assertOrgHierarchy` validates the whole tree.
- Observation/alert: `MANAGER_EXHAUSTED` returns `enablingTool: 'set_worker_schedule'` (`registry/delegation.ts:58-60`), which exists (`registry/labor.ts:919`).
- Ledger/NAV: n/a (no cash mutation).
- Evidence class: source-verified.
