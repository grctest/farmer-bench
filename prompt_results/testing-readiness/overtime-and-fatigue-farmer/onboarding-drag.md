# Onboarding drag — overtime-and-fatigue farmer

## Verdict

**Guarded.** A new hand is slower for the published ramp, and that slowness is charged to both task hours and schedulable crew capacity.

## Design intent (lat.md)

- `lat.md/machinery-labor.md#Hiring, morale, and comp` (`:41-45`) says new workers ramp over `[[src/farmbench/engine/labour-ramp.ts#onboardingRampDays]]` (14 days, +2 in planting/harvest/calving), with `ONBOARDING_HOURS_MULTIPLIER` 1.25 and a `FIELD_WORK_MIN_SKILL` floor of 0.5; skill 0.8 ends the ramp.
- The prompt §3.3 expects the ramp to slow a day-one hire on skilled work.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/labour-ramp.ts:5` — `ONBOARDING_RAMP_DAYS = 14`; `:20` — `ONBOARDING_HOURS_MULTIPLIER = 1.25`; `:23-30` — `ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2`, peak phases `['planting','harvest','calving']`.
- `src/farmbench/engine/labour-ramp.ts:54-64` — `onboardingRampDays(worker, phase)` returns 0 at skill ≥0.8, else 14 (16 in peak phases).
- `src/farmbench/engine/labour-ramp.ts:87-95` — `onboardingHoursFactorForWorker` returns 1.25 while `onboardingRampDaysRemaining > 0`, else 1; days are derived from persisted `hiredYearIndex`/`hiredDay` via `elapsedHireDays:33-51`.
- **Runtime-probed (pure helpers, synthetic state, no model provider):** `onboardingRampDays({skill:0.5},'plant')` → `14`; peak-phase value is `16` per source; the hours factor for a day-1 hire in `'plant'` → `1.25`.
- `src/farmbench/engine/task-assignments.ts:905-921` — `planChore` multiplies `effectiveHours` by `rampFactor`, so the hand is paid/fatigued for 1.25× the nominal hours and cannot skip the ramp by omitting a flag.
- `src/farmbench/engine/scheduler/capacity.ts:203-211` — `capacityResourcesForState` derives `effectiveCrewHoursFactor` as the reciprocal of the onboarding factor, so a ramping hand contributes less productive capacity.

## Observed state changes / rejection codes / score effects

- **Source-verified, not fully runtime-probed:** a skill-0.5 day-one hire booked for a 4-hour chore is charged 5 hours (`4 × 1.25`), accrues fatigue from 5 hours, and contributes `1/1.25 = 0.8` of a full crew hour in capacity. At skill ≥0.8 or after 14 elapsed days the multiplier returns to 1.
- **Rejection codes:** `INSUFFICIENT_SKILL` for work below `FIELD_WORK_MIN_SKILL` (`task-assignments.ts:784-793`); no separate "ramp active" rejection — the drag is economic, not a gate.
- **Score effect:** lower effective crew hours and higher wage cost per completed chore; no free fully productive day-one labour.

## Gap

No functional gap. The ramp is shared by chore pricing and capacity (`labour-ramp.ts:79-86` comment and call sites), which is the intended single-authority design.

## Fix direction (prose only)

None required. Optional: expose `rampDaysRemaining` and `hoursFactor` in `get_worker_performance` so an agent can forecast when a hand becomes fully productive.
