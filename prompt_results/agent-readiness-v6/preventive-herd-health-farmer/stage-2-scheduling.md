# Stage 2 — Scheduling (preventive herd-health farmer)

**Stage verdict: Fully functional (technical).** Programmes schedule bounded task lists with interval/due arithmetic, reschedule identity and year-boundary handling; scheduling itself is free. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `schedule_health_programme kind=...` | kind, interval, herd | `herdHealthToolEntries` order 94.1 | `scheduleHealthProgramme` `src/farmbench/engine/herd-health-programme.ts:97`; `MAX_HEALTH_TASKS_PER_HERD` 12 (:63) | `dueHealthTasks` :423 evaluates dues | `herdHealthAlerts` :443 | source-verified |

## Complete trace

`HEALTH_TASKS` (`herd-health-programme.ts:22-56`) publishes `minSkill` 0.4–0.6, `costCents` and `intervalDays` per kind. `scheduleHealthProgramme` validates the kind, caps the task list at 12 per herd and reuses an existing task on reschedule rather than appending a duplicate, preserving identity. `taskIsDue` (:397) is the single due authority for both the tool gate and `dueHealthTasks`, so a repeated same-day diagnostic is refused. Year boundaries are handled through `absoluteDay(yearIndex, day)`.

## Findings raised in this stage

- None.
