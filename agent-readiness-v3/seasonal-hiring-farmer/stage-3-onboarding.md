# Stage 3 — Onboarding (ramp days before full productivity)

## Intended behavior

New hands should be slower for a bounded ramp window (14 days, 16 in planting/harvest/calving) before reaching full productivity, so hiring ahead of a peak has a real lead-time cost. Intent is in `lat.md/machinery-labor.md#Hiring, morale, and comp`: new workers ramp over `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`, with peak phases slowing the ramp; the hire tool description promises "$50 hiring cost, 14-day onboarding ramp for skill<0.8" (`src/farmbench/tools/registry/labor.ts:79`).

## What works now

- The ramp primitives exist and are phase-aware: `ONBOARDING_RAMP_DAYS = 14`, `ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2`, `onboardingRampDays` returns 0 once `skill >= 0.8` else 14 (or 16 in a peak phase) (`src/farmbench/engine/labour-ramp.ts:5-28`). `onboardingPhaseForDay` derives planting (days 60–150), harvest (240–300), calving (1–40) from the real calendar day (`src/farmbench/engine/task-assignments.ts:130-157`).
- `planChore` applies the ramp: an onboarding hand gets `ONBOARDING_HOURS_MULTIPLIER = 1.25` on effective hours and a `poor` work-quality grade (`src/farmbench/engine/task-assignments.ts:162,711-719,753-765`). `assign_task` writes those hours, pay, fatigue, morale and grade into real state (`src/farmbench/tools/registry/labor.ts:832-941`) and returns an `onboarding` flag (`:988`). Probe: an explicit skill-0.5 hire returned `onboardingDays: 14`; its first chore had `effectiveHours: 5` for 4 requested hours and `workQuality: "poor"`.
- `hire_worker` returns `onboardingDays: skill >= 0.8 ? 0 : 14` (`:374`), so the agent is told the ramp at hire time.

## What is broken or missing now

- **SH-2 (High): the ramp is a skill threshold, not an elapsed-day ramp, and market hires can skip it.** `onboardingRampDays` takes only `(worker, phase)` and checks `worker.skill >= 0.8`; it never reads `hiredDay`/`hiredYearIndex` (`src/farmbench/engine/labour-ramp.ts:18-28`). `planChore` uses the returned number only as a boolean `rampDays > 0` (`src/farmbench/engine/task-assignments.ts:711-715`). Consequences, both probed on seed 1: (a) the pool's index-0 candidate at skill 0.95 hired with `onboardingDays: 0` and its first chore reported `onboarding: false` — a peak-season market hire need never ramp; (b) a skill-0.5 hire was still `onboarding: true` with `poor` quality on day 8 and would remain so indefinitely, because this persona does not train and nothing advances a day count. The advertised "14 days to full productivity" is therefore a permanent penalty for weak hires and a free pass for strong ones, not a timing lever.
- The ramp changes *effective hours* (and therefore pay, since pay is computed from effective hours at `src/farmbench/engine/task-assignments.ts:722-725`), so an onboarding hand is both slower and more expensive per unit of useful work — real economics, but decoupled from elapsed time.

## Exact fixes

- SH-2: make `onboardingRampDays` accept the worker's hire stamps and the current clock (or add a `rampDaysRemaining(worker, clock, phase)` helper): compute `elapsed = daysBetweenStamps(hiredYearIndex, hiredDay, clock.yearIndex, clock.day)`, return `max(0, window - elapsed)` while `skill < 0.8`, and interpolate the hour surcharge and work-quality grade by remaining ramp. Pass the clock from `planChore` (`src/farmbench/engine/task-assignments.ts:711-714`). Publish `rampDaysRemaining` in `hire_worker` data, `assign_task` data and `readiness.crew`. Add a seed-1 regression that a skill-0.5 hire flips to `onboarding: false` at the published 14-day mark without training.
