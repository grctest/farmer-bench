# Stage 9 — Foreman duties and interactions with crops, herds, machines and stakeholders

Allowed chores reach real engines (water rounds, feeding assistance, filing, parts runs, forage checks) and the observation publishes span usage, the allowlist/blocklist and the review backlog so the agent can see why spray/harvest cannot be delegated to this worker.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Chore planning | `planChore` and `TASK_KIND_SPECS` (`task-assignments.ts:60+`) inside `assign_task` (`tools/registry/labor.ts:1228-1350`) |
| Water rounds | chore kinds in the allowlist (`delegation.ts:524-534`) and their engine effects through `assign_task` task handling |
| Livestock reach | `feeding_assist`, `forage_cut_check`, `lambing_watch`/`night_check` are task kinds with livestock/specialty requirements (`task-assignments.ts:60-100`, `SPECIALTY_TASK_REQUIREMENTS:454-459`) |
| Machinery/facility reach | `parts_run`, `ditch_mowing`, `lane_culvert_check` task kinds |
| Records | `records_filing` |
| Observation | `foremanAllowlist`, `foremanBlockedOperations`, `reviewBacklog.criticalUnreviewed`, task queue (`observe.ts:3938-3957`; `delegation.ts:130-143`) |
| Blocked-op visibility | `get_org_chart`/`get_delegation_status` (`tools/registry/delegation.ts:120-160`, `330-374`) |

## Trace

- Public action: `assign_task`, `get_status`, `get_delegation_status`.
- Handler: `tools/registry/labor.ts`; observe view.
- Engine mutation: chore state, worker fatigue/pay, task assignment.
- Scheduler/Night: task lifecycle (`advanceDelegationNight`).
- Persisted state/invariants: `taskAssignments`, `workerSeams`.
- Observation/alert: backlog, allowlist, blocklist.
- Ledger/NAV: chore pay.
- Evidence: source-verified.

## Findings

None specific to this stage.

## Verdict

**Fully functional.**
