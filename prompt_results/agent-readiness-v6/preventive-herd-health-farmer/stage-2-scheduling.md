# Stage 2 — Scheduling — preventive herd-health farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `schedule_health_programme kind=...` | kind, interval, herd | herdHealthToolEntries | `scheduleHealthProgramme` persists task ids and intervals with record caps | due dates cross year boundaries | free scheduling; reschedule identity | source-verified |

## Complete trace

Task ids, intervals, reschedule identity, due-date arithmetic and record caps are enforced; `taskIsDue` gates diagnostics with a specific `TASK_NOT_DUE` result, so early runs are rejected rather than silently accepted. No finding.
