# Stage 3 — Leaf wetness

**Verdict: Functional but shallow.**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` expects humidity and rain to accumulate canopy leaf-wetness hours rather than emit a constant.

## Current code path

- [source-verified] `leafWetnessHours` (`engine/pests.ts:473-498`) -> `cropWeatherStress` (`engine/crop-zones.ts:1428`) -> `stand.leafWetnessHours` (`agronomy.ts:1453-1454`) -> `diseaseInfectionPressure`.

## What works

- [source-verified] Wetness blends rain hours (`precipMm * 2.5`, capped 24) with a humidity-driven dew term (`dewGap * humidity * 1.5`, capped 10), using the live RH when supplied; [runtime-probed] seed-1 max = 24 h.
- [source-verified] `pestEpidemiologyAdvice` (`tools/registry/field-work-advisory.ts:137-144`) recomputes the same wetness from `fieldWeather(weatherForRunDay(...))` so the scout card and the night tick agree on today's weather.

## What is broken or missing for the agent

- [source-verified] Only the current day's rain and tMin feed dew; there is no carry-over of canopy moisture across consecutive wet days (Y-06). A two-day drizzle and a single downpour of the same daily total are indistinguishable.
- [source-verified] The wetness threshold (`PEST_PROFILES[...].leafWetnessThresholdHours`, 10–16 h) is not published in `FieldObservation` (Y-05).

## How to fix

- Add a bounded consecutive-wet-day accumulator (e.g. `min(24, todayWetness + 0.5 * priorDayWetness)`) in `leafWetnessHours` with a named band test, and publish the profile threshold on the field read.

## Renewal (current source)

Stage is functionally live but shallow: `leafWetnessHours` (`pests.ts:473-498`) blends rain and dew and is recomputed by the scout advisory, but wetness remains single-day with a hidden 10–16 h threshold and no carry-over (F3).
