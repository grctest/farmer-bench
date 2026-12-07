# Stage 2 — Foreman setup

Hire or promote a foreman and build a bounded org tree with `assign_report`.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `hire_worker` (labor.ts:312), `promote_worker` (labor.ts:733), `assign_report` (delegation.ts:29). One entry each. |
| Reachable | `assign_report` available when any worker is employed (delegation.ts:33-34); `promote_worker` requires an employed hand (labor.ts:748-754). |
| Executed | `assignReport` (delegation.ts:183) validates worker, manager role, supervisor availability, span, then `assertOrgHierarchy`. |
| Effective | `canSupervise` accepts only the owner or an employed `foreman` (delegation.ts:57-65); spans are owner 10 / foreman 5 (delegation.ts:35-38). |
| Observable/recoverable | Rejections are specific codes: `UNKNOWN_WORKER`, `INVALID_REPORT`, `MANAGER_NOT_FOREMAN`, `MANAGER_EXHAUSTED`, `SPAN_EXCEEDED`, `HIERARCHY_INVALID`. |
| Settled/durable | `upsertWorkerSeam` persists `managerId`; `assertOrgHierarchy` checks duplicates, unknown managers, cycles and span (delegation.ts:145-180). |
| Repeatable/economical | Re-assignment to owner is allowed; span check is skipped when the manager is unchanged (delegation.ts:200-205). |

## Per-stage trace

- **Tool/schema:** `hire_worker {role?, ...}`; `promote_worker {workerId}`;
  `assign_report {workerId, managerId?}` (aliases `worker_id`, `manager_id`).
- **Registration/availability:** `assign_report` gated on an employed worker;
  `hire_worker` in the labor domain; `promote_worker` phase `M/A/E`.
- **Handler:** `assignReport`, plus inline promotion in
  `src/farmbench/tools/registry/labor.ts`.
- **Engine mutation:** `state.workerSeams[].managerId`; worker `role` set to
  `foreman` on promotion.
- **Scheduler/Night caller:** `advanceStandingDuties` (delegation.ts:424) uses
  the hierarchy at Night; `orgChart` used by the scheduler.
- **Persisted state/invariants:** worker seam + `assertOrgHierarchy`.
- **Observation/alert:** `get_org_chart` returns `{nodes}`.
- **Ledger/NAV:** none in this stage (wages are Stage 4/6).
- **Source symbol:** `src/farmbench/engine/delegation.ts#canSupervise`,
  `#assignReport`, `#assertOrgHierarchy`; `src/farmbench/tools/registry/labor.ts#laborToolEntries`.
- **Evidence class:** source-verified.

## Notes

An ordinary hand cannot become a supervisor through a caller label: the seam's
`managerId` is only trusted by `managerFor` when `canSupervise` returns true
(delegation.ts:84), and the role is only changed by `promote_worker`. The
`assign_report` rejection payload omits an enabling tool for
`MANAGER_NOT_FOREMAN`/`SPAN_EXCEEDED` (finding D-05).
