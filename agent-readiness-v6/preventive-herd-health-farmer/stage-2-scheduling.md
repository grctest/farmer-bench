# Stage 2 — Scheduling

## Stage verdict

Partially functional. `scheduleHealthProgramme` writes task ids, intervals and due dates with caps and free scheduling; due gating is not enforced when a task is later run (PHH-6) and no runtime replay of year boundaries was executed (source-verified; runtime not re-probed).

## Scope

Verify `schedule_health_programme kind=...`: task IDs, intervals, reschedule semantics, due-date/year boundaries, record caps, free scheduling and whether diagnostics may run early or only when due.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `schedule_health_programme` in `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `herdId`, `kind`, `task`, `intervalDays` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `herdHealthToolEntries` schedule invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, `#taskIsDue` (:269), `#dueHealthTasks` (:301). | source-verified |
| Scheduler / Night caller | `dueHealthTasks` drives alerts; `taskIsDue` used for coverage/due computation (:301, :337), not for execution. | source-verified |
| Persisted state / invariants | `herd.healthProgramme.tasks` with caps; `assertStateInvariants`. | source-verified |
| Observation | Due/overdue work in herd-health status. | source-verified |
| Ledger / NAV / scoring | Scheduling itself posts no fee (diagnostics do). | source-verified |

## Positive path

The agent schedules a programme for a herd; task ids and due dates are written and `dueHealthTasks` publishes due work.

## Negative / guard path

A repeated schedule is capped/deduplicated; an early diagnostic is currently accepted (PHH-6).

## Citations

`src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, `#taskIsDue` (:269), `#dueHealthTasks` (:301), `#herdHealthAlerts`.

## Stage findings

- **PHH-6 — Medium — still-open:** due gating is computed but not enforced at execution; see findings-and-fixes.md.
