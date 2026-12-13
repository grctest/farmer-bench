# Stage 2 - Heat response

Does a live daily maximum above 32 C raise `heatInjuryFactor` and feed `safetyIncidentRate`?

## Public surface

- Night roll: `src/farmbench/engine/labor-system.ts` (`rollInjury` + the Night worker loop).
- Engine: `src/farmbench/engine/safety-system.ts#heatInjuryFactor`,
  `#safetyIncidentRate`, `#workerStrainExposure`.
- Weather: `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForStateRead`.

## What the design docs promise

`lat.md/environmental-systems.md#Worker safety`: heat adds 8% per C above `HEAT_STRESS_TEMP_C`
(32 C) to the Night hazard through `heatInjuryFactor`. `lat.md/weather.md#Daily weather`: the
daily maximum temperature is the live weather input.

## Source trace

- `heatInjuryFactor(tMaxC) = 1 + max(0, tMaxC - 32) × 0.08` (non-finite -> 1).
- At Night the labor system resolves `nightWeather = weatherForStateRead({seed, climate, yearIndex,
  day})` and passes `heatInjuryFactor(nightWeather.tMaxC)` into `rollInjury`.
- `rollInjury` (hours >= 8) computes `rate = safetyIncidentRate(certified, 0.0002, fatigue,
  ppeFactor) × heatFactor` and compares one seeded uniform draw on the `labor` stream.
- `safetyIncidentRate = applyCertifiedDiscount(base) × (1 + fatigue/100) × clamp(ppe, 0.2, 1)`.
- On a hit the injury kind is `kinds[day % 4]` from `['sprain','strain','laceration',
  'heat_stress']`; severity is serious when uncertified and fatigue > 60.

## What works

- The heat factor is live, bounded, state-derived from the actual day's maximum, and genuinely
  multiplies the injury probability (a 40 C day gives 1.64x).
- The weather read is regime-aware (`weatherForStateRead` applies the persisted climate).
- Heat stress is a listed injury kind and the injury persists on the worker with a real comp
  claim.

## What is broken or missing for an AI agent

1. **Heat does not select heat-stress injuries (Medium).** The kind is `day % 4`, so a
   heat-stress record can occur on a freezing day and a hot day can record a laceration. Heat
   only scales the total probability; the incident label is calendar-driven.
2. **The rate is so small a hot week rarely produces an incident (Medium).** With base 0.0002,
   at most 1.64x heat and a few workers, a one-week heat spell has an expected incident
   probability well under one percent per worker; a fixed-seed hot week is very unlikely to
   show an incident, so the "hot week" outcome is mostly unobservable. (Arithmetic from source
   constants, not a run.)
3. **Heat reaches nothing else (Medium).** There is no worker heat alert, no shade/water/rest
   mitigation action, no heat effect on hours, morale or illness (illness risk is flat
   `WORKER_ILLNESS_DAILY_RISK`), and no heat term in owner wellbeing
   (`advanceOwnerWellbeing` is hours/distress only). The only lever is PPE and certification.
4. **Heat applies to every employed worker regardless of task (Low).** The roll does not
   distinguish field from shop work.

## How to fix

- Choose the injury kind from the hazard: when `heatFactor > 1` and the draw is a hit, weight
  or select `heat_stress` (e.g. probability proportional to the heat excess), and keep
  non-heat kinds weather-independent.
- Raise the heat term's leverage (a larger per-degree slope, a heat-specific rate, or a
  scheduled-hours multiplier) so a hot week is observable, and add a heat alert with a
  mitigation tool.
- Add a heat term to owner wellbeing and to illness risk, and expose a work-rest/shade action.
