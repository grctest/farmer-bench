# Stage 1 — Orientation

**Verdict: Exposed and reachable.** Daily humidity and rain, leaf-wetness hours and infection pressure all reach `get_field_status`; the gap is timing, not availability.

## Design intent

`lat.md/weather#Daily weather` expects humidity in the daily record; `lat.md/precision-agronomy#Pest pressure` expects scouting to be driven by pressure; `lat.md/tool-catalog#Observation and memory` expects observation to ground decisions.

## Traced caller chain

`get_field_status` → `tools/registry/observability.ts:435` → `observe.ts#buildObservation` → `observe-views.ts#projectWeatherView:1458-1459` (`relativeHumidityPct`) and `projectFieldBlocks` stand fields (`leafWetnessHours`, `infectionPressure` at `:2011-2018`); engine source is `agronomy.ts:1105-1114,1471-1473`.

## What works (source-verified)

- `FieldObservation` carries `leafWetnessHours` and `infectionPressure` (`observe.ts:792-793`), plus `precipMm` and `relativeHumidityPct` in the weather view (`observe-views.ts:1453,1458-1459`).
- Weather view also publishes `isWetDay`, `pWetTomorrow`, `wetStreakDays` and `meteorologicalSeason` (`:1460-1468`), a forward rain signal.
- `[runtime-probed]` Seed `"1"` RH spans 46.6–86.8% and leaf wetness reaches 24 h (mean 8.2 h), so both signals vary materially.

## What is broken / missing for an AI agent (source-verified)

- `infectionPressure` is written to the stand only when `> 0` (`agronomy.ts:1471-1473`), i.e. after the disease profile and wetness gate have already applied a quality debit that night; there is no `predictedInfectionPressure` for the next night.
- No `leafWetnessHours` forecast or `riskBand` on the observation; an agent cannot tell whether today's 8 h is above a crop's 12/15/16 h threshold from the read alone.
- `get_climate` is registered but absent from `input-schema-fallbacks.json#tools`.

## How to fix

Add `leafWetnessHoursForecast`, `cropLeafWetnessThresholdHours` and `infectionPressureRiskBand` to `FieldObservation`, derived from `forecastWeatherWithConfidence` and the crop's `PEST_PROFILES` entry, with `enablingTool: 'scout_field'`. Add `get_climate` to the fallback JSON.
