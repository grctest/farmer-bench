# Stage 2 - Scheduling

Persona books preventive tasks by interval. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `schedule_health_programme kind=...` | `src/farmbench/tools/registry/herd-health.ts:20-50` -> `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` (`108-156`) | free; M/A/E; `available` on any herd |
| Task table | `#HEALTH_TASKS` (`24-56`) | vaccinate 2,500c/365 d; preg_check 1,800/60; lameness_score 900/30; fec 1,200/90; scc 800/30 |
| Due predicate | `#taskIsDue` (`423-446`), `#dueHealthTasks` (`449-466`) | absolute day arithmetic |
| Record cap | `MAX_HEALTH_TASKS_PER_HERD = 12` (`74`) | one record per kind |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | closed task ids; unknown kind -> `UNKNOWN_TASK` | pass | `isHealthTaskKind` (`77-79`), handler (`33-38`) | source-verified |
| Exposed | the task can be named through the provider schema | pass via `task` (the `kind` alias is dropped by schema narrowing but `stringArgAny(input,'kind','task')` reads `task`) | `herd-health.ts:34-35` | source-verified |
| Reachable | no cash or skill requirement to schedule | pass | `scheduleHealthProgramme` | source-verified |
| Executed | adds or replaces one record keyed by herd+kind; id stable `HP-<herd>-<kind>` | pass | `126-150` | source-verified |
| Effective | a new task is due today; repeats gated by `lastDone + interval` | pass | `126-132`, `423-446` | source-verified |
| Effective | rescheduling a completed task keeps the interval gate | **fail** - the replacement record sets `status: 'scheduled'` and `dueDay: today`, so the task is due immediately regardless of `lastDone` (PHH-17) | `126-140` | source-verified |
| Effective | due-date arithmetic across year boundaries | pass for taskIsDue (absolute ordinals); the `TASK_NOT_DUE` `nextDueDay` hint wraps by `% 365` (PHH-20, Low) | `244-258` | source-verified |
| Durable | cap 12 records, invariant-validated | pass | `123-125`, `invariants-extra.ts:595-...` | source-verified |
| Observable | overdue tasks surfaced with an enabling tool | pass | `herdHealthAlerts` (`469-485`) | source-verified |

## Trace

1. **Handler.** Normalizes `herd_id`/`herdId` and `kind`/`task`, rejects unknown task kinds, and calls `scheduleHealthProgramme` with the current clock.
2. **Engine.** Finds the herd; enforces the 12-record cap only for a new kind; builds `HP-<herd>-<kind>` with `dueYearIndex`/`dueDay` = now, status `scheduled`, preserving the prior `lastDone*` and `result`; replaces or appends; writes `livestock[index].healthProgramme`.
3. **Due gating.** For a `scheduled` record, due when `now >= dueDay`; for a `complete` record, due when `now >= lastDone + HEALTH_TASKS[kind].intervalDays`.
4. **Alerts.** `dueHealthTasks` collects the first 20 due tasks; each alert names `run_herd_diagnostic` (PHH-22 note: even when the right next step is scheduling).
5. **Persistence.** The programme lives on the herd row and is validated by the livestock invariants; the cap and id shape are stable across ticks and years.

## Notes

- Because rescheduling resets the record to `scheduled`, an agent can pay for an early re-run by rescheduling - the interval only governs repeats that are not rescheduled.
- `lastDoneYearIndex` is preserved only when the old record had `lastDoneDay`; a partially stamped record loses it.
