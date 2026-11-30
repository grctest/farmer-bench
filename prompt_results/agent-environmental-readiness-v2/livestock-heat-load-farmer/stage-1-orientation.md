# Stage 1 — Orientation

**Verdict: Reads disagree with the tick under a heat regime.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth` and `lat.md/weather.md#Daily weather` expect the agent to see heat pressure versus cooling capacity before losses land.

## What works

- [source-verified] `buildObservation` publishes thermal bands and heat notices from `weatherForRunDay` (`observe-views.ts:2144`); `manage_livestock` exposes shelter/cooling seams; `get_herd_status` reports intake and shelter fields (`tools/registry/foundation.ts:212+`).

## What is broken or missing for the agent

- [source-verified] `foundation.ts:221` computes herd weather with `dailyWeather(context?.seed ?? state.configId, state.clock.day)`, while the nightly tick uses `weatherForRunDay({ climate: state.climate, ... })` (`livestock.ts:377-386`) and observation uses the same (H1). Under a +2.5 °C heat regime the tool can report a safe status while the tick applies heat bands. No `herdWeatherFor` helper exists.

## How to fix

- Extract a shared `herdWeatherFor(state, context)` returning `weatherForRunDay`, and call it from `foundation.ts:221,246` and `observe-views.ts`.

## Renewal (current source)

Stage is fully functional: `get_herd_status` (`tools/registry/foundation.ts:84,219,245`) now uses `weatherForStateRead` with the run seed/climate, matching the tick (`livestock.ts:377-386`) and observation (`observe-views.ts:2144`). Former H1 is resolved; thermal bands and notices are published.
