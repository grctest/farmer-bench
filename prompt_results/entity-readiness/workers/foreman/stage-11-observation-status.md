# Stage 11 — Observation, status and the next enabling tool

Status surfaces disclose the foreman's role, span usage, allowlist/blocklist, autonomy policy, review backlog, morale, fatigue and availability, and rejections name the next enabling action.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Org chart | `get_org_chart` (`tools/registry/delegation.ts:120-135`) from `orgChart` (`delegation.ts:109-128`) |
| Delegation status | `get_delegation_status` (`delegation.ts:330-374`) from `delegationView` (`130-143`) |
| Task queue | `get_task_queue` (`delegation.ts:136-162`) |
| Span usage | owner `directReports` in the observation (`observe.ts:3951`); foreman reports via the chart |
| Review backlog | `reviewBacklog.criticalUnreviewed` (`observe.ts:3938-3949`) |
| Allowlist/blocklist | published in the workforce observation (`observe.ts` labour block) |
| Autonomy policy | `get_worker_performance` (`labor-performance.ts:111-160`) exposes the seam policy |
| Morale/fatigue/availability | workforce status from `WorkerState` and `crew-morale.ts` |
| Enabling tools | `set_autonomy_policy`, `assign_report`, `delegate_work_order`, `rest_worker`, `hire_worker` in rejection data (`delegation.ts:102-112`; `labor.ts:1186-1210`) |
| Alerts | notices (`WORKER_INJURY`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED`, `PAYROLL_NOW`) |

## Trace

- Public action: `get_status`, `get_org_chart`, `get_delegation_status`, `get_task_queue`,
  `get_worker_performance`.
- Handler: observe view; delegation/labor registries.
- Engine mutation: none (read path).
- Scheduler/Night: notices written at Night.
- Persisted state/invariants: `workerSeams`, `taskAssignments`, `notices`.
- Observation/alert: all fields above.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

None beyond FOR-05 (misleading code on one rejection path).

## Verdict

**Fully functional.**
