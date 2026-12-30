# 1. Orientation — is the heat-spike probability and band disclosed before the hot day?

## Scope and intent

An agent must be able to see that a seeded summer heat spike exists, how often
it fires, and how large the temperature jump can be, before the hot day
arrives. Per [[weather#Daily weather]] and [[weather#Climate regimes]] the
climate readout should carry the probability and band; per [[crops#Planting timing and weather losses]]
the agent turns that into flowering-risk decisions.

## What works

- **The band is published in the observation.** `get_observation` returns both
  `weather.spikeProbabilityBand` and `infrastructure.derived.spikeProbabilityBand`
  on day 1 (seed 1), with `probabilityPct: 5`, `minUpliftC: 5`,
  `maxUpliftC: 9`, `activeMonths: [6, 7, 8]`. See
  `src/farmbench/engine/observe-views.ts#HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT`,
  `#HEAT_SPIKE_PUBLISHED_MIN_UPLIFT_C`, `#HEAT_SPIKE_PUBLISHED_MAX_UPLIFT_C`,
  `#projectEnvironmentalDerived` and `#projectWeatherView`.
- **It is unconditional.** The band is present in winter as well as summer, so
  the agent does not have to discover it.
- **The values match the live constants.** `HEAT_SPIKE_PROBABILITY = 0.05`,
  `HEAT_SPIKE_MIN_UPLIFT_C = 5`, `HEAT_SPIKE_MAX_UPLIFT_C = 9`
  (`src/farmbench/engine/weather.ts`).
- **The heat-dome readout is also present.** `weather.heatDome` publishes
  `armed`, `hotDayStreak`, `triggerTempC: 32`, `requiredHotDays` (5 in the
  current source).

Runtime evidence: `probes/probe-orientation.seed1.out` — `observation.weatherKeys`
contains `spikeProbabilityBand`; `derivedHasSpikeBand: true`; the day-158 and
day-160 observations both publish the same bounded band.

## What is broken or missing

1. **The band points at the wrong enabling tool.** `spikeProbabilityBand.enablingTool`
   is `get_weather_forecast`, but `get_weather_forecast` does not return a
   `spikeProbabilityBand` field (`hasSpikeBand: false` in
   `probes/probe-orientation.seed1.out`). An agent that follows the published
   pointer gets no band at all. The band is actually reachable via
   `get_observation` (and the field `infrastructure.derived` block).
2. **Every forecast surface is spike-blind.** `forecastWeatherWithConfidence`
   reads `dailyWeather(seed, targetDay)` when no field is supplied, and the
   observation's `forecastOutlook` calls it the same way
   (`src/farmbench/engine/observe-views.ts#forecastBandDay`). On the day before
   seed 1's day-160 spike the forecast for day 160 reports a point `tMaxC` of
   29.0 while realised truth is 34.8 (Δ 5.8 °C). `get_weather_forecast` behaves
   the same. The agent therefore cannot anticipate a particular spike, only the
   static probability.
3. **`get_climate` has no spike band and returns null on day 1.** At day 1 the
   persisted regime is still absent (`get_observation.climate` only carries
   `enabledExtremePack`, and `get_climate` returns `regime: null`) even though
   `climateRegimeForYear(seed, 0)` already resolves to `drought` without the
   catalog and `climate-normal` after the first tick. The climate section is an
   orientation dead end until the first tick.
4. **`get_field_status` drops the band.** `derivedForField` in
   `src/farmbench/tools/registry/observability.ts` returns only
   `nectarWindow`, `vernalization`, `drainageRetention`, `populationBonusSplit`
   and `driftGeometry`; the `spikeProbabilityBand` that
   `projectEnvironmentalDerived` produces is not forwarded. The field read has
   no spike surface.
5. **The band's `basis` string misnames the owner.** It says
   `weather.ts#dailyWeather seeded heat-spike draw`, but `dailyWeather` does not
   apply the spike (see [02-trigger.md](02-trigger.md)); the uplift is added in
   `applyClimateRegime` / `applyClimateRegimeState`.
6. **The Observation interface does not declare the field.**
   `src/farmbench/engine/observe.ts` (`Observation.weather`) lists `heatDome`
   but not `spikeProbabilityBand`; the runtime value only survives because the
   view spreads an untyped object (tests cast it). A typed consumer or a schema
   generator cannot see it.

## How to fix

- In `src/farmbench/engine/observe-views.ts`, either set
  `spikeProbabilityBand.enablingTool = 'get_observation'`, or add the band to
  the `get_weather_forecast` response in `src/farmbench/tools/registry/observe.ts`
  (preferred: both). Keep one source of truth by importing
  `HEAT_SPIKE_PROBABILITY`, `HEAT_SPIKE_MIN_UPLIFT_C` and
  `HEAT_SPIKE_MAX_UPLIFT_C` instead of the duplicated
  `HEAT_SPIKE_PUBLISHED_*` literals.
- Thread `state.climate` and the active events into the forecast truth so a
  forecast for a spike day carries (or at least bounds) the uplift; or document
  explicitly that forecasts are base-climate only and that the ceiling should
  be read as `p90 + maxUpliftC`.
- Return the persisted regime on day 1 before the first tick, or run the first
  climate advance at run creation so `get_climate` is never null on a fresh
  session.
- Add `spikeProbabilityBand` to `derivedForField` in
  `src/farmbench/tools/registry/observability.ts` (it is already produced by
  `projectEnvironmentalDerived`).
- Declare `spikeProbabilityBand` on `Observation.weather` in
  `src/farmbench/engine/observe.ts` and reuse the typed shape.

## Evidence class

`runtime-probed` (`probes/probe-orientation.seed1.ts`) + `source-verified`.
