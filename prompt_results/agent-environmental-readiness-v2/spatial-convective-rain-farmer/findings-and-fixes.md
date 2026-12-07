# Findings and fixes - spatial-convective-rain farmer

Severity-ranked. Counts: Critical 0, High 0, Medium 4, Low 3.

---

## Medium

### M-1 Temperature/solar spatial correlation is asserted, not modeled
- Evidence: `SPATIAL_WEATHER_CORRELATION.minimumTemperatureCorrelation` / `minimumSolarCorrelation` (`src/farmbench/engine/calibrated-weather.ts:250`) are consumed only by `spatialCorrelationPasses`, called from `assertSpatialWeatherCorrelationFloors` (`calibrated-weather.ts:278`) with `convectiveRainCorrelation(0) === 1`. No field-weather path applies distance-decayed temperature or solar correlation; each field's temperature offset is independent noise in `fieldWeather` (`src/farmbench/engine/weather.ts:859`).
- Impact: the "countywide temperature/solar correlation" claim in `lat.md/weather.md` is documentation-only, and the assertion cannot detect a real regression.
- Fix: implement a distance-decayed temperature/solar field in `fieldWeather`/`cellGeometryFor`, or delete the two floor constants and the assertion. Replace the self-referential check with one that compares two distinct field locations.

### M-2 `standardCellWeatherFor` is dead and duplicates `cellDelta`
- Evidence: `standardCellWeatherFor` (`src/farmbench/engine/spatial/weather-field.ts:347`) has no production caller; grep finds only the definition and an entry in `src/farmbench/validity/authority-map.ts:111`. Its precip-factor and hail-swath math repeats `cellDelta` (`weather-field.ts:188`).
- Impact: two implementations drift; a future caller can silently get different weather from the same inputs.
- Fix: delete `standardCellWeatherFor` and its authority-map entry, or make `cellWeatherInputs` delegate to it as the single implementation.

### M-3 Correlation is absent from default observation
- Evidence: `buildObservation` publishes no field correlation or location summary; the only exposure is the separate `get_spatial_exposure` tool (`src/farmbench/tools/registry/quotes.ts:931`).
- Impact: an agent that does not already know the tool exists has no cue that spatial correlation is observable, so diversification decisions are blind by default.
- Fix: add a `spatialWeather` slice to `buildObservation` with nearest-field correlation, mean pairwise correlation and `enablingTool: 'get_spatial_exposure'`.

### M-4 No settlement reward or counterfactual for diversification
- Evidence: scoring is a single deterministic NAV (`scoreFarmRun`); nothing in settlement or observation prices correlated risk, and no artifact compares a diversified versus concentrated footprint for one seed.
- Impact: correlation changes realized variance but not expected profit, so a fixed-seed year cannot demonstrate that diversification is rewarded; the agent cannot tell skill from seed.
- Fix: add a lifecycle counterfactual over two footprints on the same seed, and (if diversification is a designed edge) a risk-adjusted scoring term or published variance proxy.

---

## Low

### L-1 `cellWeatherInputs` silently ignores `delta` when `standard` is supplied
- Evidence: `src/farmbench/engine/spatial/weather-field.ts:307` returns `standard` fields and drops `delta` entirely.
- Impact: the API invites a caller to pass both and get inconsistent per-cell weather with no error.
- Fix: reject the combination, or document it and remove the unused `standard` branch until it has a caller.

### L-2 Storm intensity is used at field level but not at cell level
- Evidence: `fieldWeather` uses `ConvectiveCell.intensity` via `convectiveShare` (`src/farmbench/engine/weather.ts:867`), while `cellDelta`'s precip factor uses only `geometry.correlation` (`weather-field.ts:253`).
- Impact: the two layers disagree about storm strength on the same day.
- Fix: thread `ConvectiveCell.intensity` into `cellDelta`'s precip factor.

### L-3 Two FNV-1a identity bases for one field
- Evidence: `microclimateForIdentity` hashes `${parcelId}:${fieldId}` while `fieldLocationFromId` hashes the field id alone; `microclimateCentroidGapM` (`weather.ts:827`) exists to measure the gap.
- Impact: a field can have a frost-profile identity and a swath centroid in different places, confusing agent reasoning.
- Fix: use one identity basis, or publish both locations explicitly in field status.
