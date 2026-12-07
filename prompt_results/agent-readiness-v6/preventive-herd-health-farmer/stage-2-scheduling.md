# Stage 2 - Scheduling

`schedule_health_programme kind=...` adds or reschedules one preventive task. Scheduling is free;
the interval governs repeats.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | One entry (`src/farmbench/tools/registry/herd-health.ts:21-49`); args `herdId|herd_id`, `kind|task`. |
| Reachable | Pass | Requires a livestock herd present (`herd-health.ts:30-31`). |
| Executed | Pass | Handler validates `isHealthTaskKind` then calls `scheduleHealthProgramme` (`herd-health.ts:36-47`). |
| Effective | Pass | Writes/updates `healthProgramme.tasks` with stable id `HP-<herd>-<kind>` (`herd-health-programme.ts:126-149`). |
| Observable | Pass | Returned task list is visible via `get_herd_health_status`. |
| Settled | Pass | Bounded to `MAX_HEALTH_TASKS_PER_HERD = 12` (`herd-health-programme.ts:74`, `:123-125`); invariant enforces cap and day bounds (`invariants-extra.ts:567-586`). |
| Repeatable | Pass | Rescheduling maps over the existing task by kind (`herd-health-programme.ts:145-148`). |

## Trace

- Tool/schema: `schedule_health_programme` (`herd-health.ts:24`); free - no ledger write.
- Handler: `scheduleHealthProgramme` (`herd-health-programme.ts:108`).
- Engine mutation: replaces `livestock[index].healthProgramme.tasks` (`:141-150`).
- Scheduler/Night caller: none; tasks are read by `dueHealthTasks` each tick.
- Persisted state: `HealthTaskRecord` id, kind, `dueYearIndex`, `dueDay`, status, optional
  `lastDone*`, `result`.
- Ledger/NAV: none (free by design).
- Source symbols: `scheduleHealthProgramme`
  `src/farmbench/engine/herd-health-programme.ts:108`.
- Evidence class: source-verified.

## Notes

A newly scheduled (or rescheduled) task is due immediately (`dueDay = clock.day`,
`herd-health-programme.ts:130-131`), which is intentional per the inline comment. `dueDay` is
bounded 1..365 by the invariant, so a year-boundary wrap is represented by
`dueYearIndex` + `dueDay` rather than a day >365. Early diagnostics are gated in stage 3; this
stage's contract (`kind` admission, cap, free cost) is satisfied.
