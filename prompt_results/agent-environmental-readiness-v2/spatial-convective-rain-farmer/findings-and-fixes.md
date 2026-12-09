# Findings and fixes - spatial-convective-rain farmer

Severity-ranked. Counts: Critical 0, High 0, Medium 4, Low 3 (original) -> Critical 0, High 0, Medium 5, Low 3 after the enhancement pass (NEW-01).

---

## Medium

### M-1 Temperature/solar spatial correlation is asserted, not modeled
- Evidence: `SPATIAL_WEATHER_CORRELATION.minimumTemperatureCorrelation` / `minimumSolarCorrelation` (`src/farmbench/engine/calibrated-weather.ts:250`) are consumed only by `spatialCorrelationPasses`, called from `assertSpatialWeatherCorrelationFloors` (`calibrated-weather.ts:278`) with `convectiveRainCorrelation(0) === 1`. No field-weather path applies distance-decayed temperature or solar correlation; each field's temperature offset is independent noise in `fieldWeather` (`src/farmbench/engine/weather.ts:859`).
- Impact: the "countywide temperature/solar correlation" claim in `lat.md/weather.md` is documentation-only, and the assertion cannot detect a real regression.
- Fix: implement a distance-decayed temperature/solar field in `fieldWeather`/`cellGeometryFor`, or delete the two floor constants and the assertion. Replace the self-referential check with one that compares two distinct field locations.
- Re-verified: `src/farmbench/engine/calibrated-weather.ts:250-290` (source-verified) - the assertion both compares the constants directly to 0.98 and passes `convectiveRainCorrelation(0)` as both correlations; no other consumer exists; `weather.ts:859-860` still draws an independent per-field temperature offset.

### M-2 `standardCellWeatherFor` is dead and duplicates `cellDelta`
- Evidence: `standardCellWeatherFor` (`src/farmbench/engine/spatial/weather-field.ts:347`) has no production caller; grep finds only the definition and an entry in `src/farmbench/validity/authority-map.ts:111`. Its precip-factor and hail-swath math repeats `cellDelta` (`weather-field.ts:188`).
- Impact: two implementations drift; a future caller can silently get different weather from the same inputs.
- Fix: delete `standardCellWeatherFor` and its authority-map entry, or make `cellWeatherInputs` delegate to it as the single implementation.
- Re-verified: `src/farmbench/engine/spatial/weather-field.ts:347-443` (source-verified) - the only non-definition reference is `src/farmbench/validity/authority-map.ts:111`; the precip factor at `:396-399` duplicates `:251-254`.

### M-3 (Medium, corrected) Correlation is absent from default observation
- Evidence: `buildObservation` publishes no field correlation or location summary; the only exposure is the separate `get_spatial_exposure` tool (`src/farmbench/tools/registry/quotes.ts:931`).
- Impact: an agent that does not already know the tool exists has no cue that spatial correlation is observable, so diversification decisions are blind by default.
- Fix: add a `spatialWeather` slice to `buildObservation` with nearest-field correlation, mean pairwise correlation and `enablingTool: 'get_spatial_exposure'`.
- Corrected: field coordinates ARE published in the default observation - `locationM` is part of the field observation type (`src/farmbench/engine/observe.ts:913`) and is filled from the published profile (`src/farmbench/engine/observe-views.ts:2350-2362`). What is absent is pairwise correlation/summary, so the finding is narrowed to correlation, not location.
- Re-verified: `src/farmbench/tools/registry/quotes.ts:931-978` (source-verified) - `get_spatial_exposure` is still the only read of pairwise correlation.

### M-4 No settlement reward or counterfactual for diversification
- Evidence: scoring is a single deterministic NAV (`scoreFarmRun`); nothing in settlement or observation prices correlated risk, and no artifact compares a diversified versus concentrated footprint for one seed.
- Impact: correlation changes realized variance but not expected profit, so a fixed-seed year cannot demonstrate that diversification is rewarded; the agent cannot tell skill from seed.
- Fix: add a lifecycle counterfactual over two footprints on the same seed, and (if diversification is a designed edge) a risk-adjusted scoring term or published variance proxy.
- Re-verified: `src/farmbench/engine/scoring.ts:1028` (source-verified) - scoring is still the single deterministic `scoreFarmRun` NAV. A fixed-seed lens counterfactual now exists at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1094-1100`, but it patches `soil.waterMm + N` (FERTILE vs DEPLETED, arms `even-rain`/`convective-patch`), not a diversified versus concentrated footprint. The prompt's note that this was "resolved at artifact level" is therefore not supported; the finding stands.

---

## Low

### L-1 `cellWeatherInputs` silently ignores `delta` when `standard` is supplied
- Evidence: `src/farmbench/engine/spatial/weather-field.ts:307` returns `standard` fields and drops `delta` entirely.
- Impact: the API invites a caller to pass both and get inconsistent per-cell weather with no error.
- Fix: reject the combination, or document it and remove the unused `standard` branch until it has a caller.
- Re-verified: `src/farmbench/engine/spatial/weather-field.ts:307-313` (source-verified) - the `standard` branch returns before `delta` is read; `grid-tick.ts:701-706` never passes `standard`.

### L-2 Storm intensity is used at field level but not at cell level
- Evidence: `fieldWeather` uses `ConvectiveCell.intensity` via `convectiveShare` (`src/farmbench/engine/weather.ts:867`), while `cellDelta`'s precip factor uses only `geometry.correlation` (`weather-field.ts:253`).
- Impact: the two layers disagree about storm strength on the same day.
- Fix: thread `ConvectiveCell.intensity` into `cellDelta`'s precip factor.
- Re-verified: `src/farmbench/engine/weather.ts:866-871` vs `src/farmbench/engine/spatial/weather-field.ts:251-254` (source-verified) - the field path scales the convective share by intensity; the cell path never reads it. The broader formula mismatch is NEW-01.

### L-3 Two FNV-1a identity bases for one field
- Evidence: `microclimateForIdentity` hashes `${parcelId}:${fieldId}` while `fieldLocationFromId` hashes the field id alone; `microclimateCentroidGapM` (`weather.ts:827`) exists to measure the gap.
- Impact: a field can have a frost-profile identity and a swath centroid in different places, confusing agent reasoning.
- Fix: use one identity basis, or publish both locations explicitly in field status.
- Re-verified: `src/farmbench/engine/weather.ts:791,808` hash `${parcelId}:${fieldId}` while `:1503-1509` hashes `fieldId` alone (source-verified); `microclimateCentroidGapM` at `:827-836` measures the divergence. The coherent identity location is only attached when `coherentMicroclimateIdentityEnabled` (`:821-823`).

---

## New findings (enhancement pass)

### NEW-01 - Grid cell precip factor ignores the stratiform/convective split
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/spatial/weather-field.ts#cellDelta` (`:249-254`), `src/farmbench/engine/weather.ts#fieldWeather` (`:866-871`), `src/farmbench/engine/spatial/grid-tick.ts` (`:701-706`)
- Why: `fieldWeather` blends a uniform stratiform share with a distance-decayed convective share (`stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`), so a dry or stratiform day is spatially uniform. `cellDelta` instead always applies `(0.3 + 1.4 * correlation) * residual` to the day's precipitation, whether or not the day is wet or convective. On a stratiform wet day with the storm cell far away the grid path falls to roughly 0.3x while the field path stays near the residual (~0.9-1.1); on a dry day the grid still discounts water by correlation although `fieldWeather`'s convective share is zero.
- Fix: pass `isWetDay`/`convectiveCellIntensity` into `cellDelta` (or extract one shared precip-factor helper) and apply the same stratiform/convective blend as `fieldWeather`.
- Positive regression: `isWetDay: false` with a distant cell - the cell precip factor equals the stratiform residual and matches `fieldWeather`.
- Negative regression: a convective cell overhead - both paths keep the 1.75 clamp and differ only by the per-cell residual.

## Enhancement pass summary

- M-1 Confirmed (calibrated-weather.ts:250-290; weather.ts:859).
- M-2 Confirmed (weather-field.ts:347-443; only authority-map.ts:111).
- M-3 Corrected (Medium unchanged): correlation is absent, but field `locationM` IS in the default observation (`observe.ts:913`; `observe-views.ts:2350-2362`); quotes.ts:931-978 remains the only correlation read.
- M-4 Confirmed (scoring.ts:1028; the new environmental counterfactual is a soil lens, not a footprint comparison).
- L-1 Confirmed (weather-field.ts:307-313).
- L-2 Confirmed (weather.ts:866-871 vs weather-field.ts:251-254).
- L-3 Confirmed (weather.ts:791,808 vs 1503-1509).
- NEW-01 New Medium: grid precip factor ignores the stratiform/convective split.
- Counts: confirmed 6, corrected 1, invalidated 0, new 1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| M-1 | Medium | OPEN | `calibrated-weather.ts:250-290`: the 0.98 floors are still only compared against `convectiveRainCorrelation(0)` inside the assertion; `weather.ts:859-860` still draws an independent per-field temperature offset. No register fix. |
| M-2 | Medium | BY-DESIGN | `validity/authority-map.ts:110-118` declares `standardCellWeatherFor` advisory-no-caller, exercised only by tests; live per-cell truth is `cellWeatherInputs`. Residual: duplicated precip math `weather-field.ts:396-399` vs `:251-254`. |
| M-3 | Medium | OPEN | `tools/registry/quotes.ts:931-978` is still the only pairwise-correlation read; `buildObservation` publishes no spatialWeather slice. No register fix. |
| M-4 | Medium | DEFERRED | Product decision on a risk-adjusted score term plus a footprint driver: `scoring.ts:1033-1044` is still one deterministic NAV, and `runner/lifecycle-drivers-environmental.ts:1094-1100` is a soil-water lens, not a diversified-vs-concentrated comparison. |
| L-1 | Low | OPEN | `spatial/weather-field.ts:307-313` still returns `standard` before reading `delta`; `grid-tick.ts:701-706` passes no `standard`. No register fix. |
| L-2 | Low | OPEN | `weather.ts:866-871` scales the convective share by intensity while `weather-field.ts:251-254` never reads it; overlaps NEW-01, whose fix threads `isWetDay`/`convectiveCellIntensity` and would subsume the intensity gap. |
| L-3 | Low | OPEN | Two FNV bases remain (`weather.ts:791,808` vs `:1503-1509`); coherent identity is opt-in (`scenario.ts:494,720`, default false) and `microclimateCentroidGapM` (`:827-836`) has no caller. |
| NEW-01 | Medium | OPEN | `weather-field.ts:249-254` still applies `(0.3 + 1.4 * correlation) * residual` unconditionally while `weather.ts:866-871` blends stratiform and convective shares; `grid-tick.ts:701-706` passes no wet-day/intensity signal. |
<!-- closure-pass:end -->
