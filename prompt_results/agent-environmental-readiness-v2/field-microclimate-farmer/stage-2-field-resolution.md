# Stage 2 — Field resolution: does regional weather resolve to field-level weather?

Purpose: verify a field's location and profile alter its weather. **Verdict: the live field-weather path does apply the profile.**

## Design intent

`lat.md/weather.md#Field weather`:19-24; `lat.md/spatial-realism.md#Grid truth`:15.

## Source verification

- `weather.ts:730` `fieldWeather` and `:770` apply `profile.frostPocketOffsetC` (and elevation) to the field's temperature; `weather.ts:687-691` `frostPocketOffsetForProfile` is the shared accessor `[source-verified]`.
- `weather.ts:789-800` `fieldWeatherProfileForField` resolves catalog defaults by field id (`microclimateForIdentity`, `:704`) `[source-verified]`.
- `agronomy-field-weather.ts:104` applies `frostPocketOffsetForProfile` to field-level stress exposure `[source-verified]`.

## What works

Two fields under the same regional forecast get different night temperatures and stress exposure when their profiles differ — the core microclimate promise holds on this path.

## What is broken or missing for an AI agent

- **M3:** the parallel grid/cell path does not resolve the profile, so simulated cell weather can disagree with `fieldWeather` `[source-verified]`.

## How to fix

Thread the resolved profile into `standardCellWeatherFor`/`cellWeatherInputs`. See `findings-and-fixes.md` M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
