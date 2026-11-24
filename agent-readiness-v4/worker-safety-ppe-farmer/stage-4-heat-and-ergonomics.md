# Stage 4 — Heat and ergonomics (v4)

## Intended behavior

`prompts/46` §3.4 requires live-temperature heat injury factors, repetitive-strain hazards, and rest/rotation to be real and observable.

## Current state

**Works.** The worker Night roll computes `heatFactor = heatInjuryFactor(dailyWeather(seed, clock.day).tMaxC)` and passes it to `rollInjury` (`src/farmbench/engine/labor-system.ts:709-723`); `ergonomicInjuryRate` drives a strain draw (`:116-124`); fatigue/consecutive-day gates and rotation/rest helpers live in `src/farmbench/engine/wellbeing-system.ts`.

**Broken/missing — WSP-4 still-open.** The ergonomic draw ignores the `ppeFactor`/`heatFactor` arguments that `rollInjury` receives (`:108-124`), so protection does not reduce strain. The owner Night roll applies `exposure.multiplier * ppeHazardFactor(state)` but **no heat factor** (`:300-321`); the heat call at `:710-714` is the worker path. Heat/strain exposure and thresholds are absent from `get_safety_status` and `buildObservation` (WSP-3 residual). Source-verified, runtime rate probe not re-probed.

## Fix

Apply heat to the owner probability and PPE/cert multipliers to the ergonomic rate; publish heat/strain summaries in `get_safety_status`.

## Verdict

Worker heat is live; strain and owner-heat protection remain unwired and unobserved.
