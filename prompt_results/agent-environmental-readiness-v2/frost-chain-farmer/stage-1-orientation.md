# Stage 1 — Orientation

**Verdict: Exposed and reachable for stage, tender-crop identity and realized frost damage; a forward forecast-night signal is missing.** The agent can see that a stand was hurt, but not the cold night before it.

## Design intent

`lat.md/weather#Field weather#Per-field weather and soil settlement` describes the frost floor and forecasts; `lat.md/tool-catalog#Observation and memory` expects observation to ground decisions; the persona needs frost-tender crops, stage and forecast night lows.

## Traced caller chain

`get_field_status` → `tools/registry/observability.ts:435` → `observe.ts#buildObservation` → `observe-views.ts#projectFieldBlocks` (`frostDamagePct` at stand fields, `microclimate.frostPocketOffsetC`) and `projectWeatherView` (`tMinC`, work-window statuses); forecasts via `weather.ts#forecastWeatherWithConfidence`.

## What works (source-verified)

- `FieldObservation` publishes `frostDamagePct`, `crop.stage`, `microclimate.frostPocketOffsetC`, `protectedStructure`-derived fields and `soilTemperatureC` (`observe.ts:743-795`; `observe-views.ts:2011-2031`).
- `get_field_status` publishes vernalization and harvest-window views (`:880-934`) relevant to frost-sensitive timing.
- `[runtime-probed]` Seed `"1"` daily tMin reaches −10.9 °C in winter, so cold nights are real; however days with tMin ≤ 2 occur only on run days 1–31, and none in days 131–273 falls below −2.2 °C.

## What is broken / missing for an AI agent (source-verified)

- No `forecastNightMinC`, `frostTender` boolean or `frostArmStatus` in `FieldObservation`; the agent cannot see whether a guard is armed or which night it targets through field status.
- Two different tender lists exist: `water-rights.ts#FROST_TENDER_CROPS` has 7 crops (adds oats, barley) at `:866-874`, while `weather.ts` has 5 at `:45-52`; `frostHarvestGate` uses the 5-crop list and `frostPlantingGate`/arming use the 7-crop list, so the same crop can be tender at planting but not at harvest.
- No `get_frost_outlook` tool composes forecast night lows into an arming decision.

## How to fix

Add `forecastNightMinC`, `frostTender`, `frostArmTargetDay` and `frostBufferC` to `FieldObservation`; unify the tender lists in one exported constant consumed by `weather.ts`, `water-rights.ts` and both tool gates; add a `get_frost_outlook` read with `enablingTool: 'manage_water_ops'`.
