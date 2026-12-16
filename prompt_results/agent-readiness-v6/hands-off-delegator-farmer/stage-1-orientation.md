# Stage 1 — Orientation

**Verdict: fully functional.** Org chart, direct reports, task status, review backlog, quality/reliability, spend authority and owner capacity are readable, and the reads are state-derived.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_observation` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | `orgChart` (`delegation.ts:108`) derives from employed workers and seams; performance report from seams | source-verified |
| Effective | pass | hierarchy shown is the persisted one (manager seams healed only when the manager is no longer a supervisor) | source-verified |
| Observable | pass | supervisors/tasks summary (`delegationView`), alerts with enabling tools | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_observation`.
- Engine read: `orgChart` (`delegation.ts:108`), `delegationView`, `workerPerformanceReport` (`worker-performance.ts:374`), `capacityResourcesForState`.
- Persisted state: `labour.workers`, `workerSeams.managerId/spendLimitCents/reviewThreshold/autoVerify`, `taskAssignments`.
- Registration: `get_delegation_status` has exactly one registry entry (verified by name search across `src/farmbench/tools`).
- Observation: `buildObservation`, alerts.

## Notes

The write-side tools do not unlock from a read: `assign_report` and `set_autonomy_policy` require an employed foreman, so the chart the agent sees is the chart the state supports.
