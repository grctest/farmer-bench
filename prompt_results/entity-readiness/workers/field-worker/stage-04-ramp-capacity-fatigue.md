# Stage 04 — Scheduling, capacity and fatigue: the 14-day ramp

## Scope

Verify `ONBOARDING_RAMP_DAYS = 14` is live and a worker inside the ramp consumes 1.25×
hours (1.5× for vague instructions) in `capacityResourcesForState`; `updateWorkerDay` adds
`5 × max(0, hours − 8)`; `runNightDomainPasses` / labor Night subtracts 12; the ramp day
count persists across a tick; a capacity plan that ignores the ramp is visibly short.

## Evidence matrix

| Claim | Symbol | Where | Result | Evidence |
|---|---|---|---|---|
| ramp window 14 days (+2 in planting/harvest/calving) | `ONBOARDING_RAMP_DAYS`, `ONBOARDING_RAMP_PEAK_EXTRA_DAYS`, `ONBOARDING_PEAK_PHASES` | `labour-ramp.ts:6,24,28` | pass | source-verified |
| ramp ends at skill ≥ 0.8 | `onboardingRampDays` | `labour-ramp.ts:55` | pass | source-verified |
| hours multiplier 1.25 while ramping | `onboardingHoursFactorForWorker` | `labour-ramp.ts:92` | pass | source-verified |
| capacity consumes the reciprocal | `effectiveWorkerCrew += 1 / onboardingHoursFactorForWorker`, `effectiveCrewHoursFactor` | `capacity.ts:350` | pass | source-verified |
| vague clarity factor | `clarityFactor = 1/(1 + vagueShare*(VAGUE_HOURS_MULTIPLIER-1))` | `capacity.ts` | pass | source-verified |
| fatigue accrual formula | `fatigueGainForHours` | `labor.ts:170` | pass | source-verified |
| night recovery −12 | `NIGHT_FATIGUE_RECOVERY_POINTS = 12`, `nightFatigueAfterRecovery` | `labor.ts:371`, `labor-system.ts:107` | pass | source-verified |
| recovery applied only to surviving employed hands | `isNight && employed` guard | `labor-system.ts` | pass | source-verified |
| ramp day count persists | `hiredDay/hiredYearIndex` + `elapsedHireDays` (handles year wrap) | `labour-ramp.ts:38` | pass | source-verified |
| capacity short is visible | `bindableCrew` excludes unavailable; `effectiveCrewHoursFactor < 1` | `capacity.ts:350` | pass | source-verified |

## Trace

- **Exposed:** `get_action_capacity` publishes `crew`, `bindableCrew`,
  `effectiveCrewHoursFactor`, `overheadReserveHours`.
- **Reachable:** state-derived; no caller economics accepted.
- **Executed:** Night labor pass computes `hoursByOperator` (order hours + chore + duty
  hours), `updateWorkerDay`, `nightFatigueAfterRecovery`.
- **Effective:** `WorkerState.fatigue` persists; capacity is reduced by the reciprocal of
  1.25; a hand at fatigue ≥ 90 fails `workerAvailable`.
- **Observable:** readiness `fatigue`, `rampDaysRemaining` (**FW-02**), `hoursUsedToday`.
- **Settled:** fatigue/ramp changes persist into the next day via the worker record.

## Findings

- **FW-02** (Medium): `observe-alerts.ts#crewPayRampProjection` passes
  `state.clock.phase` (morning/…) instead of `onboardingPhaseForDay(state.clock.day)`, so
  the published `rampDaysRemaining` ignores the 2 peak-extra days.

## Verdict

**pass** (source-verified; FW-02 on the observation read only).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
