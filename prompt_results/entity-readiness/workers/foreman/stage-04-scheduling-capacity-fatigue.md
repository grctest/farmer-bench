# Stage 4 — Scheduling, capacity and fatigue

The foreman is counted in crew capacity, its skill scales assigned work, fatigue accrues and recovers at Night, and a highly fatigued foreman cannot take new direct reports because `assign_report` requires the supervisor to be available.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Capacity | `capacityResourcesForState`: crew `1 + employed`, effective crew-hours factor per worker (`scheduler/capacity.ts:354-420`) | source-verified |
| Skill scaling | `workerSkillFactor` (`workforce.ts:1158-1185`) used in settlement (`crop-completion-harvest.ts:1263`) and status |
| Fatigue accrual | `updateWorkerDay` (`labor.ts:171-191`) in the Night loop (`labor-system.ts:789-800`) |
| Night recovery | `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:336-339`), applied in labour Night |
| Availability gate | `workerAvailable` (`labor.ts:465-476`) |
| Span check on supervisor | `assignReport` → `supervisorAvailable` → `workerAvailable(manager, shiftHours)` (`delegation.ts:68-75`, `183-214`) |
| Span in `orgChart` | `directReports`/`spanFor` (`delegation.ts:88-105`); `assertOrgHierarchy` rejects over-span (`163-168`) |
| Task-kind binding | `TASK_KIND_SPECS` (`task-assignments.ts:60+`), `planChore` |

## Trace

- Public action: `assign_task`, `assign_report`, `activate_work_order`, `end_day`.
- Handler: labour/delegation registries.
- Engine mutation: `fatigue`, shift hours, seams.
- Scheduler/Night: capacity read, labour Night pass (`labor-system.ts:697-1170`).
- Persisted state/invariants: `WorkerState.fatigue`, `workerSeams`.
- Observation/alert: workforce status, `get_worker_exposure`.
- Ledger/NAV: overtime premium at Night (`dailyLaborCycle`).
- Evidence: source-verified.

## Findings

None. High fatigue blocks span growth through the documented `MANAGER_EXHAUSTED` path.

## Verdict

**Fully functional.**
