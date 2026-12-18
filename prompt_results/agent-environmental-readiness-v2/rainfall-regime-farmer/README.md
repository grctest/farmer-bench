# Rainfall-regime farmer — environmental readiness audit (source-verified re-run)

Lens: **calibrated precipitation structure** (Ames anchor, wet/dry Markov spells,
Gamma rain bands) shaping one whole 365-day season of water. Persona: an agent
playing a fixed-seed season through the public tool surface, reading the regime,
comparing realized rain with the anchor, tracking wet/dry spells, and scheduling
fieldwork and stress management around the rain bands. It does not chase
varieties, trade grain or run livestock, and never sets a fertilizer rate or a
price.

## Evidence policy

- **source-verified** — read in current `src/` / `lat.md` for this run.
- **historical** — carried forward from the prior report in this folder, used only
  as a lead and re-decided against current source.
- **runtime-probed** — NOT USED. Per operator instruction the fixed-seed
  dispatcher probe was skipped, no tests were run, no full-season simulation was
  executed and no model provider was called. **Runtime behavior was not
  re-probed**; every conclusion below is static file/symbol evidence.

## Documents

| Stage | Document |
|---|---|
| 1 — Orientation | [01-orientation.md](01-orientation.md) |
| 2 — Regime and forecast read | [02-regime-and-forecast.md](02-regime-and-forecast.md) |
| 3 — Realized rain versus anchor | [03-realized-rain-vs-anchor.md](03-realized-rain-vs-anchor.md) |
| 4 — Spell sequencing | [04-spell-sequencing.md](04-spell-sequencing.md) |
| 5 — Fieldwork and stress effects | [05-fieldwork-and-stress.md](05-fieldwork-and-stress.md) |
| 6 — Seasonal outcome | [06-seasonal-outcome.md](06-seasonal-outcome.md) |
| 7 — Profit | [07-profit.md](07-profit.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The calibrated generator is genuinely live: `dailyWeather` draws the seasonal
wet/dry Markov chain (now conditioned by `WET_REGIME_PROBABILITY_MULTIPLIER`)
and rescales Gamma amounts to `MONTHLY_NORMALS`, and both weather and field
observations publish realized-vs-anchor gaps and a wet/dry band. Precipitation
really reaches soil water, trafficability, ET-deficit yield factors and harvest
settlement, so the regime is consequential in principle.

The read side, however, is still split and the calibration is still
self-contradictory:

- `get_weather_forecast` calls the engine with **no climate**, so a drought or
  wet year is forecast as a normal year, while the observation's own 3-day
  `forecastOutlook` is regime-aware — two public forecasts for the same day
  disagree. The tool also advertises `fieldId`/`year_index` but ignores them.
- The generator's annual normal is **805 mm** while every anchor gap is measured
  against **959 mm**; `CALIBRATION_BANDS` registers both 700–900 mm and 950–970 mm.
- There is no season-scale regime/precipitation outlook; forecast rows and
  published forecast bands omit wet/dry band and spell structure.
- The only environment-linked NAV bucket is a soil nutrient/compaction proxy;
  nothing attributes profit to the realized rainfall regime.

**Counts: 0 Critical, 5 High, 8 Medium, 3 Low.** No baseline finding is fully
resolved, but four partial resolutions are recorded in
[findings-and-fixes.md § Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit).

## Key sources

`lat.md/weather.md`, `lat.md/crops.md`, `lat.md/land-water.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/design-decisions.md`,
`lat.md/scoring.md`, `lat.md/season-workflows.md`, `lat.md/environmental-systems.md`,
`README.md`.

`src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`, `#WET_DRY_MARKOV`,
`#PRECIPITATION_GAMMA`, `#WET_REGIME_PROBABILITY_MULTIPLIER`,
`#coherentRegimeSequence`, `#amesPrecipitationAnchorGapForSeason`;
`src/farmbench/engine/weather.ts#dailyWeather`, `#wetStateForDay`,
`#forecastWeather`, `#forecastWeatherWithConfidence`, `#weatherForStateRead`,
`#weatherYearFor`; `src/farmbench/tools/registry/observe.ts#get_weather_forecast`;
`src/farmbench/tools/registry/advanced-systems.ts#get_climate`;
`src/farmbench/engine/observe-views.ts#projectWeatherView`, `#seasonToDatePrecipMm`;
`src/farmbench/engine/observe-alerts.ts#publishedForecastBand`;
`src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`.
