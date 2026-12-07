# Stage 1 — Orientation

Read-only discovery of supervisors, reports, task queue, review backlog,
quality/reliability, spend authority and owner capacity.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `get_org_chart` (delegation.ts:120), `get_task_queue` (delegation.ts:136), `get_delegation_status` (delegation.ts:330), `get_worker_performance` (labor-performance.ts:111), `get_action_capacity` (scheduler.ts:192), `get_observation` (observe.ts:315) each appear once in the registry. |
| Reachable | All six are `phase: '*'` or read-only and have no hire gate; `get_org_chart`/`get_task_queue`/`get_delegation_status` need no labour state. |
| Executed | Handlers read `orgChart`, `delegationView`, `workerPerformanceReport`, `delegationQuality` from persisted state; no caller-forged values. |
| Effective | `get_worker_performance` reports `performance`, `delegationQuality`, `reviewThreshold`, `autoVerify`, `failedReviewTaskIds`, `reviewWithheldCents` from the worker seam and task assignments (labor-performance.ts:132-147). |
| Observable/recoverable | `get_worker_performance` attaches `enablingTool: verify_task` when failed-review tasks exist (labor-performance.ts:146). |
| Settled/durable | Reads only; no mutation. |
| Repeatable/economical | N/A (read-only). |

## Per-stage trace

- **Tool/schema:** `get_org_chart {}`; `get_task_queue {status?}`;
  `get_delegation_status {workerId?, status?}`;
  `get_worker_performance {workerId}`; `get_action_capacity {}`;
  `get_observation {}`.
- **Registration/availability:** see matrix; `get_org_chart` phase `*`,
  `get_task_queue` phase `*`, `get_delegation_status` phase `*` read-only.
- **Handler:** `orgChart`, `delegationView`, `workerPerformanceReport`,
  `delegationQuality` in `src/farmbench/tools/registry/delegation.ts` and
  `src/farmbench/tools/registry/labor-performance.ts`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `state.workerSeams`, `state.taskAssignments`,
  `state.delegation.records`; `assertOrgHierarchy` (delegation.ts:145) guards the
  hierarchy shape.
- **Observation/alert:** `get_observation` is the general readout;
  `get_worker_performance` adds the next-tool hint.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/delegation.ts#orgChart`,
  `#delegationView`, `src/farmbench/engine/worker-performance.ts#workerPerformanceReport`.
- **Evidence class:** source-verified.

## Notes

Reads do not imply a hierarchy the state lacks: `orgChart` starts from the
owner node and only emits employed workers, and `managerFor` heals a stale
manager back to the owner (delegation.ts:78-85). Write-side delegation tools
(`assign_report`, `delegate_work_order`, `verify_task`) are gated on an
employed worker (delegation.ts:33-34, 73-74, 280-282).
