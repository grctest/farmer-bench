# Spatial convective rain farmer - agentic readiness audit

Overall verdict: **READY-WITH-CAVEATS** (source-verified; no runtime probe was authorized, so
runtime behavior is *not re-probed*).

Technical result: distance-decayed convective rain is live on both settlement paths. The
day-level field path applies it in `fieldWeather` (`src/farmbench/engine/weather.ts:848`), and
the realism grid path applies it per cell in `cellDelta`/`cellWeatherInputs`
(`src/farmbench/engine/spatial/weather-field.ts:216`, `:337`) driven by
`applyGridTickToState` (`src/farmbench/engine/spatial/grid-tick.ts:1130`). Field centroids are
published to the agent through `get_observation` (`src/farmbench/engine/observe-views.ts:3169`)
and `get_spatial_exposure` (`src/farmbench/tools/registry/quotes.ts:947`).

Economic result: correlation changes each field's precipitation factor, which reaches soil
water, runoff, ponding, waterlogging/drowning gates and harvested value. Whether diversification
actually pays more than concentration is **not** measured by any committed artifact: the
persona's published counterfactual lens is a generic soil-water proxy
(`src/farmbench/runner/lifecycle-drivers-environmental.ts:1094`), and the shipped scripted
reference year is unprofitable on every published seed (`README.md:3`). So the audit concludes
"correlation is settlement-bearing, not cosmetic", but makes no profit claim for the
diversified footprint.

Fixed setup for any future runtime probe (not run here): seed 1, current ruleset, canonical
opening, 365-day horizon, public tool surface only, no live model provider.

## Index

- [01-field-location-and-zones.md](01-field-location-and-zones.md) - stage 1: field IDs, centroids, zones and how the agent orients.
- [02-correlated-storm-draw.md](02-correlated-storm-draw.md) - stage 2: one seeded convective cell per day and distance decay.
- [03-per-cell-weather-inputs.md](03-per-cell-weather-inputs.md) - stage 3: per-cell rain/temperature feeding grid water and quality.
- [04-diversified-vs-concentrated-exposure.md](04-diversified-vs-concentrated-exposure.md) - stage 4: what the agent can compare before settlement.
- [05-settlement-and-profit.md](05-settlement-and-profit.md) - stage 5: how correlation reaches NAV and what is unproven.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings, exact fixes and regression scenarios.

## Design anchors

- `lat.md/weather.md#Field weather` - per-field rain, hail, drift, `fieldWeather`,
  `fieldLocationFromId`, `convectiveRainCorrelation`, `SPATIAL_WEATHER_CORRELATION`.
- `lat.md/spatial-realism.md#Grid truth` - 1 m raster truth, dirty chunks, per-cell kernels.
- `lat.md/spatial-internals.md#Cell kernels` - `waterCellTick` and quality accumulation.
- `lat.md/precision-agronomy.md` - zone management and variable rate.
- `lat.md/crops.md#Soil` and `#Yield and harvest` - field-level water response and settlement.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory` -
  tool surface and schema fallbacks.

## Prompt-note reconciliation

- "Correlation floors are asserted when the climate system is built" - **verified**:
  `createClimateSystem` calls `assertSpatialWeatherCorrelationFloors`
  (`src/farmbench/engine/weather.ts:1296`). The assertion only checks the two literal 0.98
  floors and a trivially-true same-point rain correlation; it does not validate the decay
  scale (SCR-04).
- "Former M-4 counterfactual gap is resolved at artifact level" - **partially**: a
  `spatial-convective-rain-farmer` lens exists, but it prices `soil.waterMm + N` directly
  rather than the spatial-correlation mechanism, so it is a proxy, not a diversification
  counterfactual (SCR-08).
- "[High] grid `cellDelta` still drops distance decay" - **not reproduced**. `cellDelta`
  applies the stratiform/convective blend with `convectiveRainCorrelation(distanceKm)` when
  `isWetDay` is supplied, and the grid tick always supplies it
  (`src/farmbench/engine/spatial/grid-tick.ts:646`, `:1307`). A different, real problem was
  found in the same path: the field-level factor is applied before the per-cell factor, so
  distance decay is applied twice (SCR-01).
- "`standardCellWeatherFor` has no production caller" - **verified**: its only non-test
  references are the authority map (`src/farmbench/validity/authority-map.ts:111`); see SCR-03.

## Scope and method

Source-only audit of `/workspace/farmer-bench` at HEAD. No app, dispatcher probe, model
provider or test suite was run (rerun rules forbid the full check chain and live probes).
Every finding cites `file:line` and is marked source-verified; none is runtime-probed.
