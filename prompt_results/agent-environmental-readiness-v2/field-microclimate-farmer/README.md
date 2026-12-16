# Field-microclimate farmer - environmental readiness audit

Lens: per-field frost pockets, elevation, hail exposure and drydown rate making
identical regional weather produce different field outcomes. Fixed seed, 365
days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-field-resolution.md](02-field-resolution.md) |
| 3 | [03-frost-elevation.md](03-frost-elevation.md) |
| 4 | [04-hail-exposure.md](04-hail-exposure.md) |
| 5 | [05-drydown.md](05-drydown.md) |
| 6 | [06-differential-harvest.md](06-differential-harvest.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

All four profile dimensions are read and applied on the paths that matter
(frost/elevation in field weather, hail in damage, drydown in harvest
moisture), and the profile fields are published in the observation. Some live
paths still resolve weather without the profile, and the profile-aware cell
helper is uncalled. No High; three Medium, two Low.

## Key sources

`src/farmbench/engine/weather.ts#fieldWeather`, `#weatherForField`,
`#fieldLocationFromId`, `#hailDamageForField`, `#fieldWeatherProfileForField`,
`#MICROCLIMATE_CATALOG`, `#microclimateCentroidGapM`;
`src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`,
`#standardCellWeatherFor`; `src/farmbench/engine/crop-completion-harvest.ts`
(lines 746-753); `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct`;
`src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`;
`lat.md/weather.md#Field weather`.
