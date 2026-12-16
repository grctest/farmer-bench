# Stage 2 - Scheduling (health programme)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `schedule_health_programme {kind}` registered once via `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`. |
| Reachable | pass | Requires a herd id; kinds are the closed `HEALTH_TASKS` set. |
| Executed | pass | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` creates or reschedules one task per kind with a due date. |
| Effective | pass | Tasks persist on `herd.healthProgramme.tasks`; `#taskIsDue` (line 421) computes due/overdue from interval and last-done day; `#dueHealthTasks` projects them. |
| Observable / recoverable | pass | Alerts name the task and enabling tool; rescheduling updates the same task identity instead of duplicating. |
| Settled / durable | pass | Scheduling itself is free; state is bounded by `MAX_HEALTH_TASKS_PER_HERD = 12` and validated by the hub. |
| Repeatable / economical | pass | Year-boundary is handled by absolute-day arithmetic. |

## Trace

- Tool: `schedule_health_programme {kind}`.
- Registration: `herdHealthToolEntries`.
- Handler: registry -> `scheduleHealthProgramme`.
- Engine mutation: task list on the herd.
- Night caller: due tasks feed the herd Night pass.
- Persisted state/invariants: `healthProgramme.tasks` (cap 12).
- Observation/alert: `herdHealthAlerts`.
- Ledger/NAV: none.
- Exact symbols: `scheduleHealthProgramme`, `taskIsDue`, `dueHealthTasks`, `HEALTH_TASKS`, `MAX_HEALTH_TASKS_PER_HERD`.

## Notes

No defect found. Diagnostics are gated to due tasks unless `allowEarly` (stage 3).
