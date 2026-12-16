# Stage 2 — Heat response

Question: does a live daily maximum above 32 °C raise `heatInjuryFactor` and feed `safetyIncidentRate`?

## What works

- **source-verified** `src/farmbench/engine/safety-system.ts#heatInjuryFactor(tMaxC)` is
  `1 + max(0, tMaxC − HEAT_STRESS_TEMP_C) × 0.08` with `HEAT_STRESS_TEMP_C = 32`; it returns 1
  for non-finite input.
- **source-verified** `src/farmbench/engine/labor-system.ts:825` resolves the Night weather
  through `weatherForStateRead` and passes its `tMaxC` into `rollInjury` as `heatFactor`, so
  the injury roll sees regime-adjusted live temperature.
- **source-verified** `safetyIncidentRate(certified, baseRate, fatigue, ppeFactor)` multiplies
  the certified discount by `(1 + fatigue/100)` and a PPE clamp `[0.2, 1]`, and the Night
  labour pass uses it for the injury roll.

## Gaps

- `heatInjuryFactor` is uncapped and humidity-blind: at 45 °C it is 2.04, and it keeps growing; there is no WBGT or shade/water-mist term.
- **source-verified** `get_worker_exposure` reads `dailyWeather(seed, state.clock.day).tMaxC` directly instead of `weatherForStateRead`, so in a non-neutral climate regime the previewed heat factor differs from the one the Night roll settles (the prompt's "[Medium]" caveat is confirmed and is a real read/settle disagreement).

## Fix

- Cap the factor at a published maximum and include relative humidity (a simple THI).
- `src/farmbench/tools/registry/labor.ts#get_worker_exposure`: use `weatherForStateRead` with `state.climate` and `yearIndex`, exactly like the Night roll.
