# Stage 5 — Task assignment, supervision and span of control

The owner is the non-replaceable root supervisor: supervision cannot be assigned to it as a report, its span is 10, foremen have a strictly smaller span of 5, and a full span rejects with a specific code.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Owner span | `OWNER_SPAN_OF_CONTROL = 10` (`delegation.ts:35-36`) | source-verified |
| Foreman span | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:38-39`), strictly smaller | source-verified |
| Span authority | `spanFor` `delegation.ts:88-92`; `directReports` `94-105` | source-verified |
| Full span rejects | `assignReport` `delegation.ts:183-214` returns `SPAN_EXCEEDED` (and `HIERARCHY_INVALID` on re-validation) | source-verified |
| Owner not assignable as report | `assignReport` returns `INVALID_REPORT` for `workerId === ORG_OWNER_ID` (`delegation.ts:193`) | source-verified |
| Root cannot be replaced | `managerFor` returns the owner for the owner and heals orphan managers to the owner (`delegation.ts:77-86`); `assertOrgHierarchy` cycles terminate at the owner (`146-181`) | source-verified |
| Review credit | `verifyTask` `delegation.ts:227-426`: owner review unconditional, foreman needs `set_autonomy_policy` + rest + score floor (`FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`, `41-42`, used `296-307`) | source-verified |
| Delegate | `delegateWorkOrder` `delegation.ts:686-779`: manager must supervise, spend authority for manager and worker, qualification callback, foreman blocklist (`FOREMAN_BLOCKED_OPERATIONS`, `541-552`) | source-verified |
| Tools | `delegationToolEntries` `tools/registry/delegation.ts:17-374`, single entries per name, gated on an employed worker (`20-23` etc.) | source-verified |

## Trace

- Public action: `assign_report`, `verify_task`, `delegate_work_order`, `get_org_chart`,
  `get_delegation_status`.
- Handler: `tools/registry/delegation.ts`.
- Engine mutation: `workerSeams.managerId`, task assignment review fields.
- Scheduler/Night: `advanceDelegationNight` closes overdue tasks and auto-verifies only through a
  live foreman policy (`delegation.ts:429-521`).
- Persisted state/invariants: `workerSeams`, `taskAssignments`; `assertOrgHierarchy`.
- Observation/alert: org chart, task queue, delegation status.
- Ledger/NAV: delegated job cost authority only (no owner wage).
- Evidence: source-verified.

## Findings

- **OWN-03 (Low):** `hire_worker` caps **total employed headcount** at `OWNER_SPAN_OF_CONTROL` (`tools/registry/labor.ts:330-341`) rather than the owner's direct reports. With a foreman employed, the owner's own span can be under-filled while the hire tool refuses; the two notions of "span" are conflated.

## Verdict

**Fully functional.** Root authority, span enforcement, specific rejection codes and foreman sub-span all hold; OWN-03 is a Low cap-conflation note.
