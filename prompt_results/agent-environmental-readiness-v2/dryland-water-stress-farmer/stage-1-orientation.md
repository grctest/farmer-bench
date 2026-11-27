# Stage 1 — Orientation

**Verdict: Exposed and reachable; soil/rain/ET are visible, but a forward dry-spell outlook is not.** The agent can see stored moisture, recent rain and ET0; it cannot see crop water demand, a forecast dry spell, or a calibrated drought probability through the read tools.

## Design intent

`lat.md/weather.md#Daily weather` expects precipitation and ET in the daily record; `lat.md/tool-catalog#Observation and memory` expects field status to ground decisions; the persona needs moisture-aware stand sizing before committing seed.

## Traced caller chain

`get_field_status` → `tools/registry/observability.ts:435` → `buildObservation` (`observe.ts#buildObservation`) → `projectWeatherView` (`observe-views.ts:1435-1502`) and `projectFieldBlocks` (`:1606-1664`); `get_climate` → `advanced-systems.ts:1794`.

## What works (source-verified)

- `FieldObservation` publishes `soilWaterMm`, `waterFilledPoreSpace`, `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `amesAnchorGapMm`, `waterStressKyStage`, `etDeficitFactor` (`observe.ts:743-780,806-807`; `observe-views.ts:1617,1838`).
- Weather view publishes `precipMm`, `et0Mm`, `isWetDay`, `pWetTomorrow`, `wetStreakDays`, `dryStreakDays`, `meteorologicalSeason` (`observe-views.ts:1453-1468`) — a probabilistic dry-spell signal, not a promise.
- `[runtime-probed]` Seed `"1"` has 133 wet days, RH 46.6–86.8% and ET0 from `dailyWeather`; the daily record genuinely varies.

## What is broken / missing for an AI agent (source-verified)

- No `etPotentialMm`, `etActualMm`, crop Ky or `waterDemandMm` field in `FieldObservation`; the agent sees the ET-deficit *result* only after agronomy has applied it (`etDeficitFactor`), not the demand side needed to size a stand.
- `pWetTomorrow`/`dryStreakDays` are single-day/statistical; there is no multi-day dry-spell forecast or statement of the season's calibrated drought probability (`CALIBRATED_EXTREMES#severe_drought` is engine-only, `calibrated-weather.ts:306-311`).
- `get_climate` is registered but absent from `input-schema-fallbacks.json#tools`, so generated tool-callers cannot express it.
- No alert source names water stress explicitly: `environmentalReadinessAlerts` (`observe-alerts.ts:919`) covers waterlogging and heat but not ET deficit (source scan).

## How to fix

Add `etPotentialMm`, `etActualMm`, `cropKy`, `waterDemandMm` and a bounded `drySpellOutlookDays` to `FieldObservation`, populated from `etWaterQualityFactor` inputs and `weather.pWetTomorrow`/`dryStreakDays`. Add `get_climate` to the fallback JSON and a `waterStressAlerts()` source naming `plant_field` as `enablingTool`. Publish the calibrated drought probability as an advisory so sizing can be priced.
