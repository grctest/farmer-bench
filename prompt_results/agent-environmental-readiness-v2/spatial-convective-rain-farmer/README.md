# Spatial-convective-rain farmer - environmental readiness audit (re-audit)

Lens: distance-decayed convective-rain correlation makes neighbouring fields
wetter/drier together, changing the value of diversification. Fixed seed, 365
days, public tools.

This is a static re-audit of the remediation working tree: `lat.md` docs,
`README.md`, current `src/`, committed reference artifacts and grep. No tests,
check chain, season run or model provider was executed.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed** (none in this report), **historical**.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-field-location-zones.md](01-field-location-zones.md) |
| 2 | [02-correlated-storm-draw.md](02-correlated-storm-draw.md) |
| 3 | [03-per-cell-weather.md](03-per-cell-weather.md) |
| 4 | [04-diversified-vs-concentrated.md](04-diversified-vs-concentrated.md) |
| 5 | [05-settlement-profit.md](05-settlement-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Correlation is real and distance-decayed (`exp(-d/8.5 km)`), one storm cell is
shared by every field each day, and per-field precipitation reaches both the
scalar settlement path and the grid kernels. The remediation fixed the
comparison-tool gap: `get_spatial_exposure` now publishes field centroids,
pairwise correlations and a concentration index, and `locationM` reaches the
observation view. Of the six previous findings, 1 is resolved (M2), 2 are
partially resolved (H2: position exposed, storm-day exposure still missing; L1:
assertion now called but still tautological) and 3 remain (H1, M1, L2).

Eight new findings were added in this pass. The two High items are the still-dead
second per-cell authority (`standardCellWeatherFor`) and the double application
of the convective blend on the grid path (field-level factor multiplied again by
the cell-level factor, reaching ~0.05x-3.15x and feeding harvest quality).
Medium items cover unmeasured temperature/solar correlation floors, a
`locationM` schema omission on `set_field_microclimate`, a counterfactual lens
that prices generic soil fertility instead of rain, parcel-independent and
freely relocatable field geometry, and the non-conservative per-field rain
factor. Open count: 2 High, 5 Medium, 5 Low, 0 Critical.

## Key sources

`src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation`,
`#SPATIAL_WEATHER_CORRELATION`, `#assertSpatialWeatherCorrelationFloors`;
`src/farmbench/engine/weather.ts#fieldWeather`, `#weatherForField`,
`#fieldLocationFromId`, `#convectiveCellForDay`, `#weatherYearFor`;
`src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`,
`#standardCellWeatherFor`, `#cellDelta`, `#cellGeometryFor`;
`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks`;
`src/farmbench/tools/registry/quotes.ts#getSpatialExposure`,
`#setFieldMicroclimate`; `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate`;
`src/farmbench/tools/registry.ts#mutationToolArgKeys`;
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (lens spec);
`lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md#Grid truth`.
