# Onboarding drag — overtime-and-fatigue farmer

## Verdict

**Guarded.** A new hand is slower for the full published ramp, so a day-one hire is not fully productive on a skilled operation.

## Design intent (lat.md)

`lat.md/machinery-labor.md#Hiring, morale, and comp` covers hire-market depth and wage consequences; prompt §3.3 requires `[[src/farmbench/engine/labour-ramp.ts#onboardingRampDays]]` to slow a new hand for the full ramp.

## Current-source verification

- **source-verified** `labour-ramp.ts:54` — `onboardingRampDays(worker, phase)` returns the phase-specific ramp (14/16 days in the calibrated profiles); `:67-92` `onboardingRampDaysRemaining`/ramp-active checks persist against the clock.
- **source-verified** the ramp applies to real task performance in `task-assignments.ts:905-921` (1.25× hours factor) and `scheduler/capacity.ts:203-211` (capacity consumption), not just an advisory readout.

## Observed state changes / rejection codes / score effects

- **source-verified:** a day-one hire consumes more hours per operation for the full ramp window; the slowed hours reduce schedulable capacity and pay is computed from the actual hours.
- **Rejection codes:** none at ramp calculation; qualification gates are separate (`no-free-skilled-work.md`).
- **Score effect:** payroll and lost production from the ramp flow into NAV without a special exception.

## Gap

No functional gap.

## Fix direction (prose only)

None required. Optional: expose remaining ramp days in the worker status readout.

**Evidence: source-verified.**
