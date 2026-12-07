# Stage: fatigue accumulation and capacity ceiling

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `fatigueGainForHours` `src/farmbench/engine/labor.ts:163`; `NIGHT_FATIGUE_RECOVERY_POINTS` `:323`; `workerAvailable` `:452`; `schedulableCrewSlots` `src/farmbench/engine/scheduler/capacity.ts:635`. |
| Reachable | yes | `updateWorkerDay` `labor.ts:171-191`; Night pass `labor-system.ts:99-108,133-145`; `planChore` `task-assignments.ts:962`; capacity `capacity.ts:620-648`. |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Fatigue is persisted on the worker and checked before assignment. |
| Observable/recoverable | yes | `fatigue`, `overtimeHours`, `excessHoursIgnored` on `DailyLaborCycle` (`labor-system.ts:115-122`). |
| Settled/durable | yes | Night pass writes the recovered fatigue back to each worker (`labor-system.ts:905-913`). |
| Repeatable/economical | yes | Overtime premium priced at 1.5x and daily cap re-applied each day. |

## Per-stage trace

- Tool/schema: chore/task assignment and work-order dispatch.
- Registration/availability: `workerAvailable` requires employed, not injured,
  not ill, no approved time off, `fatigue < 90`, and `hours <= shiftHours * 1.5`
  (`labor.ts:452-463`).
- Handler: `fatigueGainForHours(hours) = min(100, 5 * max(0, hours - 8))`
  (`labor.ts:163-168`); `planChore` adds it to the planned fatigue gain
  (`task-assignments.ts:962`).
- Engine mutation: `dailyLaborCycle` caps booked hours at
  `shiftHours * 1.5`, records `excessHoursIgnored`, and accrues the overtime
  premium (`labor-system.ts:133-145`).
- Scheduler/Night caller: Night recovery
  `max(0, min(100, fatigue + exposureDebit - 12))` (`labor-system.ts:99-108`).
- Capacity ceiling: `planChore` rejects over-cap hours with `OPERATOR_EXHAUSTED`
  using `workerWithinDailyShiftCap` (`task-assignments.ts:939-951`), so the cap
  is cumulative per day, not per call. Phase crew hours come from
  `crewHoursAfterReserves` which subtracts the overhead/duty reserve
  (`capacity.ts:620-648`, `495-519`).
- Persisted state/invariants: worker `fatigue` 0..100.
- Observation/alert: capacity readout publishes crew hours and slots
  (`capacity.ts:707-719`).
- Ledger/NAV: overtime premium reaches accrued pay, then the Night pay run.
- Source symbol file:line: `labor.ts:163-191,323-326,452-463`;
  `labor-system.ts:99-145`; `task-assignments.ts:939-962`;
  `capacity.ts:620-648`.
- Evidence class: source-verified.

## Conclusion

Fatigue is persisted, recovered at Night, and gates availability; overtime is
bounded at 1.5x shift per day. Overtime cannot bypass crew capacity. Fully
functional.
