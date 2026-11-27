# Rainfall-regime farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.** The calibrated precipitation structure is genuinely live: the Ames anchor scales the solar path, a wet/dry Markov chain and Gamma rain bands drive `dailyWeather`, whiplash suppression runs on the nightly climate tick, and year zero now draws a real catalog-backed regime. The remaining core gap is **observability/fidelity of the realized-vs-anchor comparison**: the published anchor-gap readout compares a *single day's* precipitation to a *cumulative* seasonal expectation, and there is no season-scale anchor-gap tool or rainfall-regime counterfactual.

**Lens:** calibrated precipitation structure (Ames anchor, wet/dry Markov spells, Gamma rain bands) shaping a whole season's water; 365-day, fixed-seed, public tool surface. No live model provider was invoked.

## Stage docs

1. [Orientation](stage-1-orientation.md)
2. [Regime and forecast read](stage-2-regime-and-forecast-read.md)
3. [Realized rain versus anchor](stage-3-realized-rain-versus-anchor.md)
4. [Spell sequencing](stage-4-spell-sequencing.md)
5. [Fieldwork and stress effects](stage-5-fieldwork-and-stress-effects.md)
6. [Seasonal outcome](stage-6-seasonal-outcome.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/weather.md#Daily weather` / `#Forecasts` / `#Climate regimes` — now states the calibrated generator is live and year zero is real.
- `lat.md/design-decisions.md#Determinism first` — seed-addressed draws.
- `lat.md/crops.md#Crop development` / `#Yield and harvest` — water-stress response.
- `lat.md/land-water.md#Drainage` / `#Irrigation timing` — water interaction.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Info, compliance, and systems`.

## Key source symbols

- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` (:17), `#WET_DRY_MARKOV` (:138), `#PRECIPITATION_GAMMA` (:185), `#coherentRegimeSequence` (:111), `#amesPrecipitationAnchorGapMm` (:38), `#meteorologicalSeasonForMonth` (:74).
- `src/farmbench/engine/weather.ts#dailyWeather` (:319), `#dailyWetStatesForSeed` (:228), `#weatherForRunDay` (:1465), `#forecastWeatherWithConfidence` (:553), `#createClimateSystem` (:944), `#climateRegimeForYear` (:716).
- `src/farmbench/engine/observe-views.ts` weather/climate view (:1000-1066).
- `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (:421); `advanced-systems.ts#get_climate` (:1670).

## What works

- The anchor, Markov spells and Gamma bands are imported and consumed by the live generator (`weather.ts:14-34`, `:228-260`, `:336-353`); `dailyWeather` emits wet/dry streaks and `pWetTomorrow`.
- `get_climate` returns a real year-zero regime (`createClimateSystem` :944, `climateRegimeForYear` :716), and `get_weather_forecast` returns 7-day point forecasts with central-80% bands via `forecastWeatherWithConfidence` — previously flagged as unreachable because `forecastWeather.ts` was absent; now defined in `weather.ts:553`.
- Whiplash suppression is on the live nightly climate path (`weather.ts:890-934`, `:759-779`).

## What is broken / missing

- `amesPrecipitationAnchorGapForSeason` is fed **today's** `precipMm` (`observe-views.ts:1021-1024`), so the readout is a large negative number unrelated to accumulated seasonal rain.
- `amesPrecipitationAnchorGapMm` (annual constants, `calibrated-weather.ts:38-40`) has *no* production caller.
- `WET_DRY_MARKOV` transition interpretation is explicitly marked provisional (`calibrated-weather.ts:131-137`).
- No rainfall-regime counterfactual lens; seed 1 of the scripted reference year is unprofitable.

See [findings-and-fixes.md](findings-and-fixes.md).
