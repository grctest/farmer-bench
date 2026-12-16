# Findings and fixes - spatial convective rain

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. `standardCellWeatherFor` is a second per-cell authority with no production caller

- Evidence: `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor`
  (line 372) computes a full per-cell weather value; the only live caller of
  `cellWeatherInputs` is `src/farmbench/engine/spatial/grid-tick.ts` line 963,
  which passes no `standard` argument. `src/farmbench/validity/authority-map.ts`
  entry 112 records it as test-only. The prompt's caveat names this.
- Impact: two implementations of the same truth can drift; a future caller can
  pick the wrong one with no gate to stop it.
- Fix: delete `standardCellWeatherFor` and the optional `standard` branch of
  `cellWeatherInputs` (keeping its argument list at the four live inputs), or
  make the grid tick call it as the single authority and delete the inline
  path. Update `authority-map.ts` in the same change.

### H2. Correlation and field geometry are not exposed to the agent

- Evidence: `fieldLocationFromId` and `convectiveCellForDay` exist, but no tool
  output includes `locationM`, storm centroid, or `convectiveRainCorrelation`.
  `get_field_status` shows zones, acres, soil and a forecast band only.
- Impact: the persona's whole edge - correlated exposure - cannot be evaluated
  by the agent before committing land purchases; it is only observable after
  the fact through realized weather.
- Fix: in `src/farmbench/engine/observe-views.ts` field weather projection, add
  `locationM`, `distanceToStormCellKm` and `convectiveCorrelation` (today's
  cell), with an `advisory-projection` basis, and surface them through
  `get_field_status`. Publish the same values for each field so the agent can
  compute a footprint correlation matrix itself.

## Medium

### M1. Per-field precipitation is multiplicative and non-conservative

- Evidence: `src/farmbench/engine/weather.ts#fieldWeather` returns
  `precipMm * precipFactor` with
  `precipFactor = stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`.
- Impact: fields far from the cell get only 0.2x the convective rain; because
  E[correlation] < 1 across spread fields, the farm's expected total rain falls
  as fields spread out. Diversification is confounded with an attenuation bias.
- Fix: renormalise the factors across the farm's fields so the mean factor is
  ~1 (a storm rains somewhere), or document the attenuation explicitly in
  `lat.md/weather.md#Field weather` and the agent readout.

### M2. No diversified-vs-concentrated comparison tool

- Evidence: no tool reads field geometry or correlation; `get_field_status` is
  per-field.
- Fix: add a read-only `get_spatial_exposure` (or a field on `get_climate`)
  returning centroid distances, pairwise correlations and a simple
  concentration index (e.g. mean pairwise correlation across planted fields).

## Low

### L1. The correlation-floor assertion is tautological

- Evidence: `src/farmbench/engine/calibrated-weather.ts#assertSpatialWeatherCorrelationFloors`
  tests `spatialCorrelationPasses(convectiveRainCorrelation(0), ...)` where the
  value is exactly 1 for any decay constant.
- Fix: assert the decay at real distances, e.g.
  `0.25 <= convectiveRainCorrelation(10) <= 0.4` (exp(-10/8.5) = 0.309) and
  monotonicity at 1/5/20 km.

### L2. Two hash bases for one field's position

- Evidence: `fieldLocationFromId` hashes the field id; `locationForMicroclimateIdentity`
  hashes `parcelId:fieldId`; `microclimateCentroidGapM` publishes the gap
  (`lat.md/weather.md#Field weather`).
- Fix: use one identity function for storm swath, hail and frost profiles, or
  persist `microclimate.locationM` at opening so both paths agree.

## Checked and working

- `convectiveRainCorrelation` is a calibrated exponential with an 8.5 km decay.
- `fieldWeather` applies the correlated factor in both forecast and settlement,
  and `weatherForField` is the shared resolver.
- `cellWeatherInputs` feeds the live grid tick per dirty cell.
- `fieldLocationFromId` deterministically maps ids to +-5 km centroids.
