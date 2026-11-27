# Rainfall-regime farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: PARTIALLY READY.** The calibrated precipitation generator is live: the Ames solar anchor, seasonal wet/dry Markov chain and Gamma rain bands all feed `dailyWeather`, whiplash suppression runs on the annual regime sequence, and a real catalog-backed regime is installed from year zero. The dominant blocker is the *observability* of the realized-vs-anchor comparison: the weather view computes `amesAnchorGapMm` from a single day's rain, while only the field view uses accumulated `seasonPrecipMm`. There is no rainfall-regime counterfactual tool and no profitable fixed-seed proof for this lens.

**Lens:** calibrated precipitation structure (Ames anchor, wet/dry Markov spells, Gamma rain bands) shaping one 365-day season; fixed seed, public tool surface only. No live model provider invoked. All claims below are **source-verified** by direct reads; **no runtime probe was run by this audit**.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Regime and forecast read](stage-2-regime-and-forecast-read.md)
3. [Realized rain versus anchor](stage-3-realized-rain-versus-anchor.md)
4. [Spell sequencing](stage-4-spell-sequencing.md)
5. [Fieldwork and stress effects](stage-5-fieldwork-and-stress-effects.md)
6. [Seasonal outcome](stage-6-seasonal-outcome.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/weather.md` (Daily weather, Forecasts, Climate regimes, Field weather), `lat.md/crops.md` (Crop development, Yield and harvest), `lat.md/land-water.md` (Drainage, Irrigation timing), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/design-decisions.md`, plus root `README.md`.

## Key source anchors (current line numbers)

- `src/farmbench/engine/calibrated-weather.ts` — `#AMES_ANCHOR`:18, `#amesPrecipitationAnchorGapMm`:39, `#amesPrecipitationAnchorGapForSeason`:54, `#meteorologicalSeasonForMonth`:75, `#coherentRegimeSequence`:112, `#WET_DRY_MARKOV`:139, `#PRECIPITATION_GAMMA`:186, `#SPATIAL_WEATHER_CORRELATION`:237.
- `src/farmbench/engine/weather.ts` — `#dailyWeather`:319, `#wetStateForDay`:263, `#dailyWetStatesForSeed`:228, `#forecastWeatherWithConfidence`:572, `#climateRegimeForYear`:837, `#climateRegimeSequence`:880, `#advanceClimateState`:1011, `#createClimateSystem`:1065, `#applyClimateRegimeState`:1522, `#weatherForRunDay`:1586.
- `src/farmbench/engine/observe-views.ts` — weather view `#amesAnchorGapMm`:1472 (single-day input), field view `#amesAnchorGapMm`:1838 (season input); `src/farmbench/engine/weather.ts#nextFieldRainAccumulator`:103.
- `src/farmbench/tools/registry/advanced-systems.ts#get_climate`:1794; `src/farmbench/tools/registry/observe.ts#get_weather_forecast`:463.

## What works

- Calibration constants are consumed, not merely declared: solar anchor at `weather.ts:314`, Markov transitions at `:235-250`, Gamma amount bands at `:337-353`, convective cell at `:280-296`.
- Forecast confidence is reachable through a public tool (`get_weather_forecast`, `observe.ts:463-523`); the cited `forecastWeather.ts` file is absent but `forecastWeatherWithConfidence` is defined in `weather.ts:572`.

## What is broken or missing

- Weather-view anchor gap uses one day's precipitation (`observe-views.ts:1472-1475`) against a day-prorated 959 mm expectation — a large spurious deficit on most days.
- `amesPrecipitationAnchorGapMm` (`calibrated-weather.ts:39`) has no production caller; no season-scale regime-status tool exists.
- The wet/dry chain is seeded by seed+month only (`weather.ts:228-260`); the regime multiplier is applied afterwards (`weather.ts:1522-1575`), so a "wet" regime changes amounts but not spell probability.
- No fixed-seed year demonstrates profit attributable to reading the regime; published seed 1 loses money (`docs/reference/scripted-year-baseline.json`).
