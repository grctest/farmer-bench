# 03 - Onboarding ramp

## Intent (docs)

`lat.md/machinery-labor.md#Hiring, morale, and comp`: `onboardingRampDays` is 14 days,
extended by 2 in planting, harvest and calving; `ONBOARDING_HOURS_MULTIPLIER` 1.25 is
charged while ramping; skill at 0.8 ends the ramp. `lat.md/scheduler.md#Capacity`: the
capacity factor is the reciprocal of that multiplier.

## Source truth

`src/farmbench/engine/labour-ramp.ts`:

- `ONBOARDING_RAMP_DAYS = 14`, `ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2`,
  `ONBOARDING_HOURS_MULTIPLIER = 1.25`, peak phases planting/harvest/calving.
- `elapsedHireDays` (lines 34-52) floors `(clockYear - hiredYear)*365 + day - hiredDay`,
  returning 0 when the hire stamps are missing or non-finite.
- `onboardingRampDays` returns 0 once `skill >= 0.8`, else 14 or 16.
- `onboardingRampDaysRemaining` subtracts elapsed days (clamped at 0).
- `onboardingHoursFactorForWorker` returns 1.25 while any ramp day remains.

Consumers: `src/farmbench/engine/task-assignments.ts#planChore` multiplies chore hours by
the factor (line 1050) and `src/farmbench/engine/scheduler/capacity.ts` divides a ramping
worker's crew contribution by the same factor (line 356), so a new hand is slower in both
chore pricing and dispatch capacity. Hire stamps are written by
`src/farmbench/tools/registry/labor.ts:633-634`.

## Runtime probe

Worker with skill 0.6, hired day 10, clock day 13:

```
ramp days (planting): 16
ramp remaining after 3 days: 13
hours factor: 1.25
```

## Assessment

Pass. The drag lasts the full ramp (14/16 days), applies to real work pricing and crew
capacity, and ends early only on real skill. One Info note (P30-O1): a worker with missing
hire stamps gets `elapsedHireDays = 0`, so the ramp never expires; hire tools stamp both
fields, but restored or hand-built state could pin the penalty. The exact fix is to treat
missing stamps as ramp-complete (or backfill them at load) rather than as day zero.
