# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified`, `runtime-probed`, `artifact`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` | yes | yes | yes | 13 |
| `src/farmbench/engine/calibrated-weather.ts#WET_DRY_MARKOV` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibrated-weather.ts#PRECIPITATION_GAMMA` | yes | yes | yes | 7 |
| `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibrated-weather.ts#amesPrecipitationAnchorGapMm` | yes | yes | yes | 1 (declaration only) |
| `src/farmbench/engine/calibrated-weather.ts#amesPrecipitationAnchorGapForSeason` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibrated-weather.ts#meteorologicalSeasonForMonth` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#wetStateForDay` | yes | yes | yes | 4 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 97 |
| `src/farmbench/engine/weather.ts#weatherForRunDay` | yes | yes | yes | 80 |
| `src/farmbench/engine/weather.ts#validateDailyWeather` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` | yes | yes | yes | 20 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | 1 (declaration only) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe-alerts.ts#forecastBandDay` | yes | yes | yes | 4 |
| `src/farmbench/engine/observe-views.ts#projectWeatherView` | yes | yes | no (internal) | 6 |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | yes | 5 |

## Source files checked

- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present (`get_climate` absent)
- `src/farmbench/engine/forecastWeather.ts` — **MISSING** (prompt reference is stale;
  the live symbol is `weather.ts#forecastWeatherWithConfidence`)

## lat.md references

All resolved: `weather.md`, `crops.md`, `land-water.md`, `tool-domains.md`,
`tool-catalog.md`, `design-decisions.md`, `environmental-systems.md`.

## Runtime probes (seed `1` unless stated)

| Probe | Result |
|---|---|
| `get_climate` before first tick | `{ regime: null, history: [], definition: null }` |
| `get_climate` after first `end_phase` | `climate-normal` neutral, `precipitationMultiplier: 1` |
| `get_observation.weather` day 1 | `isWetDay: true`, `pWetTomorrow: 0.169`, `meteorologicalSeason: "MAM"`, `dailyAnchorGapMm: -1.405`, `seasonAnchorGapMm: -1.405`, `forecastBand` present |
| `get_field_status` day 1 | returns `fields` with `seasonPrecipMm`, `rainMmLast24h/48h`, `soilWaterMm`, `trafficabilityReason`, `waterFilledPoreSpace` |
| `get_weather_forecast {days: 3}` | `OK`; forecasts include point + `confidence` p10/p50/p90, `bandDetail: 'coarse'`; no `isWetDay`/`wetStreakDays` |
| `manage_work_windows {action:'read'}` | `OK`; spray/harvest/outdoor windows exposed |
| `weatherYear('1')` totals | 875.6 mm, 128 wet days, max dry run 12, max wet run 7 |
| `weatherYear('2'/'3'/'farmbench')` | 745.6 / 1132.4 / 835.6 mm |
| Expected from Markov + monthly normals | 805.0 mm, 123.7 wet days |
| `forecastWeatherWithConfidence` under drought regime (day 5) | truth 0 mm / 10.2 °C; forecast 1.5 mm / 9.4 °C (climate ignored) |
| Soil-only trafficability sweep (seed 1, loam) | 1 saturated tick of 1,460; 360 frozen ticks |
| `exportToolSchemas()` | `get_climate` present; properties are generic read args; `manage_work_windows` exposes many unrelated keys |

## Summary

- Anchors checked: 21; missing: 0
- Zero-caller anchors: 1 (`weatherYearFor`)
- Stale prompt path: 1 (`src/farmbench/engine/forecastWeather.ts`)
- Full 365-day tool-driven season: not executed (probe-time limitation)

## Implementation verification (2026-12-30)

Source changes were re-verified against the current tree with focused,
targeted checks (operator directive: no full suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/rainfall-regime-readiness.test.ts` | 7 pass / 0 fail (48 assertions): F-01 regime-aware forecast, F-02/F-06 opening regime + season summary, F-03 precipitation lens, F-05 Markov persistence, F-07 band wet/dry state, F-08 field anchor gap, F-10 rain-saturation forecast warning |
| `bun test tests/unit/engine/calibrated-weather.test.ts` | 7 pass / 0 fail — swapped Markov table pinned |
| `bun test tests/unit/engine/weather-calibrated-live.test.ts` | 10 pass / 0 fail — wet-day count vs stationarity band |
| `bun test tests/unit/engine/weather.test.ts` | 29 pass / 0 fail — Markov transitions and regimes |
| `bunx biome check <13 touched files>` | 0 errors (8 pre-existing warnings, 1 info) |

### Corrected source anchors (supersedes the "Missing"/stale anchors above)

- `src/farmbench/engine/weather.ts#liveNormalDailyPrecipMm` — new; day-of-year
  monthly-normal expectation for `dailyAnchorGapMm`.
- `src/farmbench/engine/calibrated-weather.ts#amesAnchorGapForSeason` — new;
  pro-rated 959 mm Ames-anchor gap.
- `src/farmbench/engine/calibrated-weather.ts#weatherRegimeForClimateKind` —
  new; shared climate-kind → wet/normal/dry mapping.
- `src/farmbench/engine/weather.ts#weatherYearFor` — **not present** in the
  current tree (stale anchor in the original verification table).
- `src/farmbench/engine/forecastWeather.ts` — still absent; the live symbol is
  `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`.

### Intentional non-regenerated deltas

- Swapping `WET_DRY_MARKOV` to the published Ames/ISU convention changes the
  generated weather series and all derived hashes for every seed. Golden /
  reference snapshots were not regenerated (operator directive).
- `docs/reference/scripted-year-baseline.json` `lensCounterfactuals` entry for
  `rainfall-regime-farmer` is stale after the F-03 precipitation-lens
  replacement.
- The scripted 365-day baseline still reports `harvestedCropLots: 0`; the
  rainfall lens is now a real precipitation mechanism and the forecast/climate
  tool surface is complete, while the scripted-driver harvest limitation is
  recorded as an intentional known artifact delta.
