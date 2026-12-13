# Path: onboarding ramp

Scope: whether a new hand is slower for the full ramp. Docs:
`lat.md/machinery-labor.md#Hiring, morale, and comp`,
`lat.md/scheduler.md#Capacity`.

## Ramp

`src/farmbench/engine/labour-ramp.ts`:

- `ONBOARDING_RAMP_DAYS` 14, plus 2 in planting/harvest/calving
  (`onboardingRampDays`, `:5`, `:22-30`, `:54-64`),
- skill at or above 0.8 ends the ramp (`:58-59`),
- `onboardingRampDaysRemaining` subtracts elapsed hire days from the persisted
  hire stamps (`:33-51`, `:67-77`),
- `ONBOARDING_HOURS_MULTIPLIER` 1.25 while ramping (`:20`, `:87-95`),
- `FIELD_WORK_MIN_SKILL` 0.5 for field chores and work-order binding (`:13`).

## Application

- Crew capacity: `capacityResourcesForState` divides each ramping worker's
  contribution by the 1.25 hours factor (`effectiveWorkerCrew`) before deriving
  `effectiveCrewHoursFactor`
  (`src/farmbench/engine/scheduler/capacity.ts:367-390`, `:409`).
- Chore pricing uses the same factor through
  `onboardingHoursFactorForWorker` (`labour-ramp.ts:79-95`).
- Field work is refused below the 0.5 skill floor
  (`scheduler/index.ts:335`, `FIELD_WORK_MIN_SKILL` re-export `:247`).

## Assessment

PASS in the documented sense: the ramp is state-derived from hire stamps and
skill, and it slows the new hand through extra crew hours. Note (F4) that the
ramp does not reduce a completed operation's effect - a day-one hire with skill
>= 0.5 runs a machine at the same per-order effect, only consuming more crew
hours. That matches the documented `ONBOARDING_HOURS_MULTIPLIER` design, but it
is weaker than objective 5's "must not complete a qualified operation at full
effect".

Runtime behaviour not re-probed.
