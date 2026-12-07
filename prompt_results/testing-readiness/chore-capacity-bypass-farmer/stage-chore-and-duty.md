# Stage: chore assignment and standing-duty hours

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `planChore` `src/farmbench/engine/task-assignments.ts:765`; `schedulableCrewSlots` `src/farmbench/engine/scheduler/capacity.ts:635`; `dutyHoursReservedForState` `src/farmbench/engine/workforce.ts:890`. |
| Reachable | yes | `assign_task` handler calls `planChore` (`tools/registry/labor.ts:1195`); duty hours feed `overheadReserveHoursForState` (`capacity.ts:495-519`). |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Chores charge worker hours and the daily cap; duties reduce crew hours. |
| Observable/recoverable | yes | `dutyHoursReserved` published in scheduler status (`tools/registry/scheduler.ts:277`); chore `data` reports hours/pay/fatigue. |
| Settled/durable | yes | Chore hours accumulate on `choreHoursToday`; duty completions persist. |
| Repeatable/economical | yes | Daily cap and phase crew budget re-applied each phase/day. |

## Per-stage trace

- Tool/schema: `assign_task` chore handler.
- Registration/availability: `planChore` validates the kind against
  `TASK_KIND_SPECS` (`task-assignments.ts:59-169,786-789`), skill, specialty,
  certifications, target, and the cumulative daily shift cap
  (`workerWithinDailyShiftCap`, `:939-951`).
- Handler: `planChore` returns a `PlannedChore` with effective hours, pay and
  fatigue (`:973-1005`).
- Engine mutation: only `DOMAIN_EFFECT_CHORES` (water/feeding/forage/upkeep)
  apply a domain effect through `applyChoreEffect`
  (`tools/registry/labor.ts:103-112,1437-1452`). `spray` and
  `harvest_support` are **not** in that set, so a chore cannot apply a field
  spray or harvest reserved for the scheduler.
- Scheduler/Night caller: standing duties are executed by the roster Night
  pass (`delegation.ts:424` `advanceStandingDuties`).
- Duty hours: `dutyHoursReservedForState` sums
  `hours × assignees / intervalDays` (`workforce.ts:890-898`) and is added to
  the overhead reserve before crew hours are derived
  (`capacity.ts:495-519,620-648`).
- Persisted state/invariants: `workerWithinDailyShiftCap` reads
  `choreHoursToday` for the absolute day (`labor.ts:522-542`).
- Observation/alert: scheduler status publishes `dutyHoursReserved`
  (`tools/registry/scheduler.ts:277`).
- Ledger/NAV: chore pay accrues to the worker, settled at Night.
- Source symbol file:line: `task-assignments.ts:765-1005`;
  `tools/registry/labor.ts:103-152,1437-1452`; `workforce.ts:890-898`;
  `capacity.ts:495-519,620-648`.
- Evidence class: source-verified.

## Conclusion

A chore cannot execute a field operation reserved for the scheduler, and
standing-duty hours reach the live capacity path. The legacy
`schedulableCrewSlots` helper is the subject of the Low finding in
`findings-and-fixes.md`.
