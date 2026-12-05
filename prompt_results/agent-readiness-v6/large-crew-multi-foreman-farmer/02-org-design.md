# 2 Org design — multi-foreman tree

Evidence: source-verified.

| Tool | Registration/availability | Engine | Observation consistency | Verdict |
|---|---|---|---|---|
| `assign_report` `tools/registry/delegation.ts:29` | M/A/E, requires ≥1 employed (`:33-34`) | `delegation.ts#assignReport:183`: unknown worker `UNKNOWN_WORKER`; non-foreman manager `MANAGER_NOT_FOREMAN` (`canSupervise:57`); exhausted manager `MANAGER_EXHAUSTED` (`supervisorAvailable:68`); over-span `SPAN_EXCEEDED` (`:200-205`); then `assertOrgHierarchy:145` (self-manage, unknown manager, non-supervisor span 0, cycle walk) else `HIERARCHY_INVALID` | seam `managerId` persisted via `upsertWorkerSeam` | Pass |
| `get_org_chart` `delegation.ts:120` | `*` read | `orgChart:108` heals stale manager to owner (`managerFor:78-85`: stored non-supervisor/unknown → `W-owner`) | nodes w/ directReports | Pass |
| `get_delegation_status` `delegation.ts:330` | `*` readOnly | `delegationView:130` (supervisors = orgChart nodes owner or with reports) + runner records | **same `delegationView`/`orgChart` source as `get_task_queue`** (`:155`) — consistent hierarchy (CRE-03 `spanLimit`/`foremanAllowlist` published in observe views `observe-views.ts:3107,3229`) | Pass |
| `get_task_queue` `delegation.ts:136` | `*` read | lifecycle tasks ≤50 latest w/ status filter | supervisors from same view | Pass |

Constants: `OWNER_SPAN_OF_CONTROL=10` (`delegation.ts:35`, matches hire cap), `FOREMAN_SPAN_OF_CONTROL=5` (`:38`). Invariant caller: `assertOrgHierarchy` enforced in `state/invariants-extra.ts:642`, so a corrupt seam (cycle/over-span) fails the Night invariant gate rather than silently dispatching. Low note: `MANAGER_EXHAUSTED` hint is `set_worker_schedule` (`delegation.ts registry:58-60`); that tool only rests the hand if caller passes `timeOffDays>0` (`labor.ts:976,1014`) — hint omits the argument (CRE-V6-07 Low, in findings).
