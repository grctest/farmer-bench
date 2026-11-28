# Stage 1 — Orientation: tMax, thermal bands, herd status, ration scores and shelter

Purpose: the agent must see heat pressure versus cooling capacity. **Verdict: the general observation is regime-aware, but `get_herd_status` is not — the primary finding.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/weather.md#Daily weather`:7; `lat.md/environmental-systems.md#Worker safety`:31.

## Source verification

- `tools/registry/foundation.ts:219-225` uses `dailyWeather(context?.seed ?? state.configId, state.clock.day)` for herd weather (H1) `[source-verified]`.
- `engine/livestock.ts:377-386` tick uses `weatherForRunDay({ climate: state.climate, ... })`; `observe-views.ts:2413-2421` also regime-aware `[source-verified]`.
- No `herdWeatherFor` helper exists in `src/farmbench` `[source-verified]`.

## What works

`buildObservation` publishes regime-correct tMax and heat streak/streak-arming data, so an agent reading `get_observation` sees true heat pressure in a heat year.

## What is broken or missing for an AI agent

- **H1:** the tool the prompt points at (`get_herd_status`) reads neutral-season weather, so its thermal status and cold/heat signals can contradict the tick [source-verified].

## How to fix

Share one `herdWeatherFor(state, context)` helper across `foundation.ts` and `observe-views.ts`. See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
