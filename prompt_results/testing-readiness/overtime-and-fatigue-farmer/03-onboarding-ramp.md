# Onboarding ramp

## Scope

`onboardingRampDays` must make a new hand slower for the full ramp.

## Design anchors (read first)

- `lat.md/machinery-labor.md#Hiring, morale, and comp` — "`onboardingRampDays` is `14` days, extended by `2` in planting, harvest and calving, with `ONBOARDING_HOURS_MULTIPLIER` of `1.25` charged while ramping and a `FIELD_WORK_MIN_SKILL` floor of `0.5` for field chores; skill at `0.8` ends the ramp."
- `lat.md/scheduler.md#Capacity` — `capacityResourcesForState` uses the reciprocal onboarding factor as the crew-hours factor.
- Source: `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` (line 55), `#onboardingRampDaysRemaining` (line 68), `#onboardingHoursFactorForWorker` (line 87), `ONBOARDING_RAMP_DAYS` (14), `ONBOARDING_HOURS_MULTIPLIER` (1.25), `ONBOARDING_RAMP_PEAK_EXTRA_DAYS` (2); `src/farmbench/engine/task-assignments.ts#planChore` (line 897, ramp at lines 1088-1093) and `#onboardingPhaseForDay` (line 174); `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (line 350).

## Source verification

- `onboardingRampDays(worker, phase)` returns 0 once `worker.skill >= 0.8`; otherwise `14`, plus `2` in `planting`, `harvest` and `calving`.
- `onboardingRampDaysRemaining` subtracts `elapsedHireDays` derived from the persisted `hiredYearIndex`/`hiredDay` stamps.
- `onboardingHoursFactorForWorker` returns `1.25` while ramping, `1` after.
- `planChore` multiplies `effectiveHours` by the ramp factor and reports `onboarding: boolean`; the same factor's reciprocal lowers `effectiveCrewHoursFactor` in `capacityResourcesForState`.
- Onboarding phase windows in the engine: `calving` days 1-40, `planting` 60-150, `harvest` 240-300, otherwise `field` (`task-assignments.ts:167-194`).

## Runtime probe (seed `1`)

Hire `W-NEW` with skill `0.5` on day 1 (calving window):

```text
hire: onboardingDays 16, rampDaysRemaining 16, hiredYearIndex 0, hiredDay 1
onboardingRampDays(w, 'field') = 14; onboardingRampDays(w, 'planting') = 16
day 1  assign 8h water_round -> OK, effectiveHours 10, payCents 22000, onboarding true, fatigue 10
day 17 remaining 0, factor 1
day 17 assign 8h water_round -> OK, effectiveHours 8,  payCents 16000, onboarding false
day 60 planting rampDays 16
day 200 off-peak rampDays 14
```

The ramp is applied to real task performance: the same 8 h request costs 10 h, 10 h of fatigue (10 points at the 8 h threshold) and 22,000c (8 regular hours + 2 overtime hours at 1.5x) instead of 8 h / 16,000c.

Capacity effect: a fresh skill-0.5 hand gives `effectiveCrewHoursFactor` of `1 / 1.25 = 0.8`; with crew `2` and a 6 h morning window, `phaseCapacity` computes `6 * (0.8 + 1) = 10.8` crew-hours against `12` for a skilled hand (existing test `FW-03` passes; probe's later `capacityResources` at skill 1 reported factor 1, crewHours 12).

## Status

- Evidence class: `source-verified` and `runtime-probed` (seed 1)
- Outcome: **supported** — the ramp lasts 14/16 days, charges 1.25x hours and lowers crew capacity for the full window.
- Note (F4): `workerSkillFactor` (used by harvest settlement, `src/farmbench/engine/crop-completion-harvest.ts:1464`) reads skill, performance and fatigue but not the onboarding factor; the ramp is only visible through chore hours and crew capacity.

See [findings-and-fixes.md](findings-and-fixes.md) F4.

