# Stage 2 — Heat response

Question: does a live daily maximum above 32 °C raise `heatInjuryFactor` and feed `safetyIncidentRate`?

## What works

- **source-verified** `src/farmbench/engine/safety-system.ts#heatInjuryFactor` is
  `1 + max(0, tMaxC − HEAT_STRESS_TEMP_C) × 0.08` with `HEAT_STRESS_TEMP_C = 32`, returning 1 for
  non-finite input.
- **source-verified** the Night labour pass resolves weather through
  `weatherForStateRead` with `state.climate` and `clock.yearIndex`
  (`src/farmbench/engine/labor-system.ts:816–825`) and passes `tMaxC` into `rollInjury` as
  `heatFactor`. The prompt's "night weather source" claim is verified resolved.
- **source-verified** `rollInjury` multiplies `safetyIncidentRate(certified, 0.0002, fatigue,
  ppeFactor)` by `heatFactor` for the injury draw (`labor-system.ts:286–296`).
- **source-verified** `get_safety_status` uses `weatherForRunDay`, which delegates to
  `weatherForStateRead` (`src/farmbench/engine/weather.ts:2029–2050`), so the status heat factor
  and the Night heat factor share one regime-aware basis.

## Gaps

- **source-verified** `heatInjuryFactor` is uncapped and humidity-blind (carried F4): at 45 °C it is
  2.04 and keeps growing; `relativeHumidityPct` exists in `DailyWeather` but is never read by the
  safety path.
- **source-verified** `get_worker_exposure` still reads raw `dailyWeather` (carried F1,
  `labor.ts:2099`), so in a non-neutral climate regime the previewed heat factor differs from the
  settled Night roll. The prompt's caveat is confirmed.
- **source-verified** the heat-dome uplift never reaches the worker heat factor.
  `resolveWeatherForDay` adds `activeHeatDomeUpliftC` only when the caller passes `events` and
  `tick` (`weather.ts:2098–2106`); `agronomy.ts:1267–1274` does pass them, but
  `labor-system.ts:817–822` and `observe.ts:1462–1467` do not. During an armed heat dome the
  agronomy tMax is raised while the injury roll and the status readout use the unraised tMax.
- **source-verified** heat enters only the ≥ 8-hour incident roll: `rollInjury` returns before the
  heat-weighted draw when `hoursWorked < 8` (`labor-system.ts:285`), and `ergonomicInjuryRate`
  has no heat term. A 6–7.9-hour shift shows a heat factor in the readout but settles no heat
  hazard.
- **source-verified** the injury `kind` is `kinds[day % 4]` (`labor-system.ts:297–303`), not the
  hazard that fired; `heat_stress` appears on a fixed calendar cadence and a heat-driven draw can
  be labelled `sprain` or `laceration`.

## Fix

- `src/farmbench/engine/safety-system.ts#heatInjuryFactor`: cap at a published maximum (e.g. 2.0)
  and add a humidity/THI term from `DailyWeather.relativeHumidityPct`.
- `src/farmbench/tools/registry/labor.ts#get_worker_exposure`: use `weatherForStateRead` exactly
  like the Night roll.
- `src/farmbench/engine/labor-system.ts:816–825` and
  `src/farmbench/tools/registry/observe.ts#get_safety_status`: pass `events: state.events` and
  `tick: clock.ticks` to the weather resolver, matching `agronomy.ts`.
- `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate`: accept a heat factor and multiply
  it in, or document that heat is deliberately incident-only and remove the heat factor from the
  6–8-hour readout.
- `src/farmbench/engine/labor-system.ts#rollInjury`: select the injury kind from the hazard that
  fired (ergonomic → strain, heat-weighted incident → heat_stress/sprain), not `day % 4`.
