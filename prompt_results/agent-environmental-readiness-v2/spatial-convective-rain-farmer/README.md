# Spatial-convective-rain farmer - environmental readiness audit

Lens: distance-decayed convective-rain correlation makes neighbouring fields
wetter/drier together, changing the value of diversification. Fixed seed, 365
days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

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

Correlation is real and distance-decayed (`exp(-d/8.5 km)`), per-field precip
is applied in settlement and forecasts, and the grid consumes per-cell inputs.
Two authorities exist for per-cell weather, one of them dead
(`standardCellWeatherFor`), and the correlation/geometry is not exposed to the
agent. Two High, two Medium, two Low.

## Key sources

`src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation`,
`#SPATIAL_WEATHER_CORRELATION`, `#assertSpatialWeatherCorrelationFloors`;
`src/farmbench/engine/weather.ts#fieldWeather`, `#weatherForField`,
`#fieldLocationFromId`, `#convectiveCellForDay`;
`src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`,
`#standardCellWeatherFor`, `#cellGeometryFor`, `#cellDelta`;
`src/farmbench/engine/spatial/grid-tick.ts` line 963;
`lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md#Grid truth`.
