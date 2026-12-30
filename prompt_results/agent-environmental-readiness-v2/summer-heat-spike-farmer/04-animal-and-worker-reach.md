# 4. Animal and worker reach — does the spike raise heat load or safety risk?

## Scope and intent

Per [[community-welfare#Animal care]] and the livestock heat bands, a seeded
spike's `tMaxC` must raise herd heat load (intake/gain/health/mortality) through
the documented 32–38 °C bands, with an enabling mitigation. On the labour side
the same temperature must raise the Night worker-injury hazard through
`heatInjuryFactor`, and the published safety readout must show it.

## What works

- **Livestock intake and herd heat load move.** `heatIntakeFactor`
  (`src/farmbench/engine/livestock-ration.ts`) slides from 32 °C (0.95) to 38 °C
  (0.7) and applies humidity bands, airflow, density and water levers.
  `heatFactorForHerd` and `thermalReserveForHerd`
  (`src/farmbench/engine/livestock-tick.ts`) consume the day's `runWx.tMaxC` /
  `relativeHumidityPct`, and the loss feeds the Night attrition notice
  (`HERD_ATTRITION`) and effective gain/yield/mortality multipliers.
- **Seed 1 spikes are above the herd bands.** Day 160 `tMax 34.8 °C`,
  RH 65 → `heatIntakeFactor = 0.853` (no-spike 29.4 °C → 1.0); day 143
  `41 °C` → 0.7. The mitigation levers behave as documented: barn/shade rooms
  (`shelterKind: 'barn'`) recover the factor to 0.897–0.927, 12 h airflow to
  0.943, no water drops it further to 0.753.
- **Enabling mitigations exist and are routed.** `manage_livestock` exposes
  `shelter (shelterKind: open/windbreak/shelter/barn)` and
  `microclimate (airflowHours 0–24, ...)`, and the `herd:heat_window` alert
  points at `manage_livestock action:shelter` /
  `action:microclimate`. `shelterThermalRelief` and the airflow branch are the
  live settlement paths.
- **Worker heat reaches the Night injury roll.** `rollInjury`
  (`src/farmbench/engine/labor-system.ts`) multiplies
  `safetyIncidentRate(...)` by `heatFactor = heatInjuryFactor(nightWeather.tMaxC)`
  derived from `weatherForStateRead` (spike applied). Day 160 gives
  `heatInjuryFactor(34.8) = 1.224` and a heat-stress injury kind is in the
  roll's kind table.
- **The safety readout carries the factor.** `get_safety_status` returns
  `heatFactor: 1.224` on seed 1 day 160 and per-worker
  `strainExposure[].temperatureC = 34.8 / heatFactor = 1.224`.
  `get_observation` also publishes `weather.heatDome`.

## What is broken or missing

1. **`heatInjuryFactor` is uncapped and humidity-blind.**
   `src/farmbench/engine/safety-system.ts#heatInjuryFactor` is
   `1 + max(0, tMaxC - 32) * 0.08`, so 38 °C → 1.48, 41 °C → 1.72, 50 °C → 2.44,
   60 °C → 3.24 and still rising. The livestock band uses humidity and caps at
   a floor, but the worker multiplier ignores relative humidity entirely, even
   though the tick has `nightWeather.relativeHumidityPct`.
2. **No worker heat-safety alert is emitted.** `observe-alerts.ts` only maps
   `id.includes('heat_safety')` to `buy_ppe` (line ~5999); no code creates such
   an alert. On seed 1 day 160 (34.8 °C) the only heat alert in `get_observation`
   is the layer `herd:heat_window`. There is no worker-facing "heat stress" alert
   and no enabling tool pointer for `buy_ppe` / rescheduling.
3. **`get_worker_performance` projects injury risk without heat.**
   `src/farmbench/tools/registry/labor-performance.ts` calls
   `injuryRiskFor(state, worker, worker.shiftHours)` with the default
   `heatFactor = 1`, while `injuryRiskFor` accepts a heat factor and
   `get_safety_status` computes the real one. On seed 1 day 160 the published
   `injuryRiskPct` equals the no-heat value (`0.04`). The projected read is not
   the same risk the Night roll will use.
4. **The layer heat-window alert can quote a sub-threshold forecast.** On day
   160 the alert message reads `forecast tMax 30.1C (32C intake threshold)` even
   though the trigger was today's 34.8 °C spike (`hotDayC = max(today,
   forecast)`). Because the forecast is spike-blind, the message understates
   the actual heat on the day it warns about.
5. **The persisted heat dome does not reach the livestock tick.**
   `src/farmbench/engine/livestock.ts` calls `weatherForRunDay` without the
   `events`/`tick` arguments, so `activeHeatDomeUpliftC` is never applied to
   `runWx`. The seeded spike does reach livestock (through the climate regime),
   but the named dome does not — an inconsistency between the two heat
   mechanisms.
6. **No worker-facing mitigation lever is wired to the injury factor.**
   `buy_ppe` reduces `ppeFactor` (and hence `safetyIncidentRate`), but there is
   no tool that reduces `heatInjuryFactor` (shade/rest/water/heat-acclimation),
   so the only agent response to a worker heat warning is PPE or not scheduling
   work.

## How to fix

- In `src/farmbench/engine/safety-system.ts#heatInjuryFactor`, cap the factor
  (e.g. `Math.min(1.6, ...)`) and add a relative-humidity term consistent with
  the published THI/intake bands; pass `nightWeather.relativeHumidityPct` from
  `labor-system.ts`.
- Emit a `heat_safety` alert in `src/farmbench/engine/observe-alerts.ts` when
  the realised or forecast `tMaxC >= HEAT_STRESS_TEMP_C`, with
  `enablingTool: 'buy_ppe'` and a reschedule hint; reuse the existing
  `id.includes('heat_safety')` mapping.
- Pass `heatInjuryFactor(weatherForRunDay(...).tMaxC)` into
  `injuryRiskFor` in `src/farmbench/tools/registry/labor-performance.ts` so the
  projection matches the Night roll.
- Fix the heat-window message to quote `hotDayC` (the max of today and the
  forecast) and include the actual date.
- Pass `events: state.events, tick: context.completedClock.ticks` into the
  `weatherForRunDay` call in `livestock.ts` so the heat-dome uplift settles as
  it does for agronomy.
- If a worker heat mitigation is intended, add a bounded relief lever (e.g.
  shade/rest schedule) that scales the heat factor, and wire its enabling tool.

## Evidence class

`runtime-probed` (`probes/probe-animal-worker.seed1.ts`) + `source-verified`.
