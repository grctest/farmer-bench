# Findings and fixes - spatial convective rain

Ranked Critical / High / Medium / Low. Every finding is source-verified at file:line.
No runtime probe was authorized, so no finding is runtime-probed. There are no Critical or
High findings: the end-to-end loop is wired and the correlation is settlement-bearing.

Counts: Critical 0, High 0, Medium 3, Low 7.

## SCR-01 - Field-level and cell-level convective factors compound on the grid path

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/spatial/grid-tick.ts:1201` (`local = weatherForField(...)`),
  `:1303` (`dayPrecipMm: local.precipMm`), `:721` (`cellDelta`),
  `src/farmbench/engine/spatial/weather-field.ts:291`-`294`,
  `src/farmbench/engine/weather.ts:866`-`876`.
- Why: the field-local precipitation already carries `exp(-d_field/8.5)` attenuation; the
  per-cell blend multiplies by `exp(-d_cell/8.5)` again. Effective decay is roughly twice as
  steep, and close to the storm both factors exceed 1, so a cell can receive ~1.75x of an
  already-amplified field value. The field mean of the grid no longer equals `fieldWeather`,
  and grid quality (settled at harvest) is priced from the compounded value.
- Exact fix: pass the regime-resolved **regional** day precip to `updateDirtyChunks`
  (`grid-tick.ts:1303`) instead of `local.precipMm`, or divide the convective term in
  `cellDelta` by the field-centroid correlation so the cell factor is relative to the field
  mean. Keep `isWetDay`/intensity as supplied at `grid-tick.ts:646`-`662`.
- Regression, positive: for a uniform raster, the acre-weighted mean cell precip equals
  `fieldWeather(...).precipMm` within tolerance, and distance decay is applied exactly once.
- Regression, negative: within-field variation from the residual and profile deltas is
  preserved; water quality stays clamped to [0,1]; no RNG stream or draw changes.

## SCR-02 - Temperature and precip residual are independent per field; the 0.98 floors are never measured

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/weather.ts:864`-`874` (`tempOffset` and `residual` keyed by
  `fieldId`, salts 0/1), `src/farmbench/engine/calibrated-weather.ts:250`-`290`.
- Why: adjacent fields get uncorrelated ±1 °C offsets (and independent residual noise), so the
  published countywide temperature/solar targets are contradicted by the only per-field path.
  `spatialCorrelationPasses` is called only with the same-point rain value
  (`calibrated-weather.ts:284`), so nothing measures the generated correlation.
- Exact fix: derive a shared, storm-anchored temperature anomaly at the field centroid using
  `convectiveRainCorrelation`, keep the persisted microclimate profile as the only local
  offset, and key the new draw on a fresh salt. Add a calibration observation that computes
  the correlation between two nearby fields' generated series and asserts it clears the
  published floor.
- Regression, positive: neighbouring fields share temperature anomalies; the calibration
  report shows a measured value instead of an assertion.
- Regression, negative: microclimate elevation/frost-pocket offsets still differentiate
  fields; existing seed/day draws (salts 0/1) are untouched if the new salt is used.

## SCR-09 - Persisted microclimate centroid is split between reads and grid settlement

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/quotes.ts:1072` (persist `locationM`),
  `src/farmbench/engine/weather.ts:866` (field path honours it),
  `src/farmbench/engine/spatial/grid-tick.ts:643` (grid centroid is id-derived),
  `:1317`-`1324` (profile forwarded only under coupling),
  `src/farmbench/engine/spatial/weather-field.ts:139`-`148`.
- Why: an agent that sets a field centroid sees `get_field_microclimate`/observation weather
  move, but the grid tick keeps the id-derived centroid unless
  `microclimateGridCouplingEnabled` is set; when it is set, the elevation/frost-pocket offset
  is applied by both `fieldWeather` and `cellDelta`. The two settlement paths therefore
  disagree in both flag positions.
- Exact fix: always forward the persisted `locationM` into the grid cell geometry (it is
  simply the field's location), and when coupling is enabled pass only the fields the field
  path has not already applied - or give `fieldWeather` a neutral profile for the grid input.
- Regression, positive: the tool read, the field settlement and the grid agree on one
  centroid and one profile application.
- Regression, negative: fields without an explicit profile keep the id-derived centroid and
  unchanged hashes.

## SCR-03 - `standardCellWeatherFor` is an uncalled second per-cell authority

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/spatial/weather-field.ts:388`-`484`; only non-test reference
  is `src/farmbench/validity/authority-map.ts:111`.
- Why: it computes `(0.3 + 1.4 * correlation) * residual` and never applies the
  stratiform/convective wet-day blend used by the live `cellDelta` path
  (`weather-field.ts:281`-`294`). It is dead today but is an exported, plausible-looking
  authority that would disagree with `fieldWeather` on stratiform wet days if adopted.
- Exact fix: delete it, or reimplement it as
  `cellWeatherInputs(weather.precipMm, weather.tMinC, weather.tMaxC, cellDelta(...))` so one
  per-cell formula exists; add a parity test against `fieldWeather` for a wet stratiform day.
- Regression, positive: any future caller gets the live blend.
- Regression, negative: cell variability from the `cellDelta` residual and profile deltas is
  preserved for existing grid runs.

## SCR-04 - Correlation-floor assertion does not validate the decay scale

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/calibrated-weather.ts:278`-`290`.
- Why: `samePoint = exp(0) = 1` passes for any non-negative decay, so a negative
  `convectiveRainDecayKm` (correlation growing with distance) is accepted; zero decay only
  throws indirectly through NaN.
- Exact fix: assert `Number.isFinite(decayKm) && decayKm > 0` and
  `convectiveRainCorrelation(decayKm) < samePoint` (e.g. within epsilon of `exp(-1)`).
- Regression, positive: a mis-set or inverted decay fails at `createClimateSystem`.
- Regression, negative: the shipped 8.5 km constant passes and no draw moves.

## SCR-05 - `weatherYearFor` has no caller

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/weather.ts:1680`-`1699`.
- Why: it is a regime-aware year builder listed as an intended symbol, but nothing in `src/`
  calls it (only `weatherYear`, `weather.ts:1672`, is exported publicly). Two year authorities
  exist and one is dead.
- Exact fix: use it in the climate-aware year consumers (observation/season readouts that
  loop `weatherForRunDay` themselves) or remove it from the public surface.
- Regression, positive: one regime-aware year path.
- Regression, negative: callers needing raw `dailyWeather` keep `weatherYear` unchanged.

## SCR-06 - `get_spatial_exposure` shows geometry but not the day's realized exposure

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/quotes.ts:947`-`999`.
- Why: it returns pairwise correlation and an average, but not the current storm cell,
  per-field distance/intensity, or the resulting precip factor, so the agent cannot see which
  fields are under the cell today.
- Exact fix: add a read-only block with `convectiveCellForDay(seed, day)` distance per field,
  intensity, and the field-level `precipFactor` from the `fieldWeather` blend (no new draws).
- Regression, positive: the agent sees today's correlated exposure and can act on it.
- Regression, negative: existing `fields`/`pairs`/`averageCorrelation` keys are unchanged.

## SCR-07 - `set_field_microclimate` claims to be priced but posts nothing

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/quotes.ts:1001`-`1093` (description at `:1009`;
  no ledger entry in the handler).
- Why: the description says "Bounded and priced from the engine profile helper", but the
  handler only writes `field.microclimate`; a geometry mutation that moves settlement inputs
  is free and unpriced.
- Exact fix: either charge a small operations fee through `postLedgerEntry` (and return it in
  the result), or change the description to state it is a free bounded mutation.
- Regression, positive: the tool's cost claim matches its behavior.
- Regression, negative: bounded values and the persisted shape stay identical.

## SCR-08 - The persona's counterfactual lens is a generic soil proxy

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1094`-`1100`.
- Why: `spatial-convective-rain-farmer` is a `soilLens` over `soil.waterMm + N` with
  `even-rain`/`convective-patch` arms. It never varies footprint dispersion or the
  correlation, so no published artifact measures the diversification edge.
- Exact fix: add a paired footprint lens on the same seed (clustered vs dispersed centroids)
  through `runLensCounterfactual`, or explicitly document the proxy in the lens metadata.
- Regression, positive: the edge is either evidenced or explicitly marked unmeasured.
- Regression, negative: the existing lens and all 120 published deltas keep their hashes.

## SCR-10 - `cellWeatherInputs`'s `standard` parameter silently disables per-cell spread

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/spatial/weather-field.ts:337`-`360`.
- Why: when `standard` is supplied, the function returns standard values and ignores the
  per-cell `delta`. No production caller passes it today, but it is exported and would turn
  the spatial path into a no-op without any warning.
- Exact fix: remove the parameter, or rename it to an explicit non-spatial escape hatch and
  refuse it from the live tick.
- Regression, positive: no caller can accidentally bypass spatial spread.
- Regression, negative: the grid tick call at `grid-tick.ts:736` is byte-identical.
