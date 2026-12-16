# Onboarding ramp

Covers `lat.md/machinery-labor.md#Hiring, morale, and comp` (committed-artifact) against
source (source-verified).

## Rule

`onboardingRampDays(worker, phase)` (`src/farmbench/engine/labour-ramp.ts:55`):

- a worker with skill ≥ 0.8 has no ramp;
- otherwise 14 days (`ONBOARDING_RAMP_DAYS`), plus 2 in planting, harvest and calving
  (`ONBOARDING_RAMP_PEAK_EXTRA_DAYS`) via `ONBOARDING_PEAK_PHASES`;
- `onboardingRampDaysRemaining` subtracts elapsed hire days from the persisted hire stamp;
- `onboardingHoursFactorForWorker` returns the 1.25× hours multiplier while ramping.

## Consumers

The ramp is shared by chore pricing and the crew-hours factor in scheduler capacity, so a
new hand is slower in both the one-off chore path and work-order dispatch. The field-work
minimum skill floor is separate: a hand below it cannot take field chores at all.

## Observed outcome

A day-one hire cannot act as a fully productive hand: hours are surcharged for the ramp
length, and peak-season hires ramp longer. The multiplier is driven by persisted hire stamps,
never a caller label.
