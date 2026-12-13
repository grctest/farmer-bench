# Findings and fixes

Ranked by severity for the overtime-and-fatigue strategy. Evidence is
source-read only; runtime behaviour was not re-probed.

## F1 - MEDIUM - Night accrues the same duty hours twice and bypasses the 1.5x cap

- **Where:** `src/farmbench/engine/labor-system.ts:778-797`,
  `dailyLaborCycle` (`:172-204`), `updateWorkerDay`
  (`src/farmbench/engine/labor.ts:171-191`).
- **What:** at Night, `bookedHours = max(operatorHoursWorkedOnDay, rawHours)`
  where `rawHours` includes the day-scoped duty hours. `dailyLaborCycle` then
  adds fatigue (capped at 1.5x shift) and the overtime premium for
  `bookedHours` to the worker. Immediately after, `updateWorkerDay` is called
  again with `hoursWorked = rawHours` and adds uncapped fatigue and full pay for
  the same hours. When duty hours set `bookedHours`, one day's hours are
  counted twice, and the second accrual is not bounded by
  `DAILY_SHIFT_CAP_MULTIPLIER`.
- **Why it matters:** the documented 1.5x cap is not a hard cap on the Night
  accrual, and a 20-hour duty day can add fatigue/pay for 20 hours after the
  cycle already priced 12.
- **Fix:** settle each hour once at Night - either use the `dailyLaborCycle`
  result as the final worker state and skip the second `updateWorkerDay`, or
  pass only the unbooked remainder
  (`max(0, rawHours - operatorHoursWorkedOnDay(state, id, day))`).

## F2 - LOW - crew slots ignore hired-hand fatigue

- **Where:** `src/farmbench/engine/scheduler/capacity.ts:403-425`.
- **What:** `fatigueMultiplier` is derived from `extendedSystems.wellbeing`
  (the owner), not from hired `WorkerState.fatigue`. An exhausted hand still
  contributes a full crew slot; only the dispatch gate
  (`src/farmbench/engine/scheduler/index.ts:321-329`) refuses them.
- **Fix:** derive the crew-hours factor from per-worker availability (or
  document that the dispatch gate is the sole authority).

## F3 - LOW - `schedulableCrewSlots` is fatigue-blind

- **Where:** `src/farmbench/engine/scheduler/capacity.ts:700-713`.
- **What:** the helper only subtracts one reserve slot; it never reads fatigue,
  injury or time off. It is a capacity helper, not the availability authority.
- **Fix:** rename or document it as a reserve-only helper, or fold the
  availability-derived crew count into its input.

## F4 - INFO - onboarding drag is hours, not task effect

- **Where:** `src/farmbench/engine/labour-ramp.ts:87-95`,
  `src/farmbench/engine/scheduler/capacity.ts:367-390`.
- **What:** the 1.25x ramp factor raises the crew hours a new hand consumes; it
  does not scale down a completed operation's effect. A day-one hire with skill
  >= `FIELD_WORK_MIN_SKILL` (0.5) runs the same per-order effect at extra crew
  cost. This matches the documented `ONBOARDING_HOURS_MULTIPLIER` design but is
  weaker than objective 5's "full effect" wording.

## Verified paths (no finding)

- Fatigue accumulation and the 90-point availability cutoff:
  `src/farmbench/engine/labor.ts:163-168`, `:465-476`;
  `src/farmbench/engine/scheduler/index.ts:321-327`.
- Night recovery: `src/farmbench/engine/labor.ts:336`,
  `src/farmbench/engine/labor-system.ts:104-113`, `:951-958`.
- Critical-review withholding and release:
  `src/farmbench/engine/labor.ts:364-441`,
  `src/farmbench/engine/delegation.ts:227-426`, `:440-483`.
- Daily 1.5x seam at dispatch:
  `src/farmbench/engine/scheduler/index.ts:326-329`,
  `src/farmbench/engine/labor.ts:562-610`.
