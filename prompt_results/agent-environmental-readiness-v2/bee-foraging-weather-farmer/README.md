# Bee-foraging-weather farmer - environmental readiness audit

Lens: rain, wind and temperature gate bee flight and nectar collection, cutting
honey gain. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-placement.md](02-placement.md) |
| 3 | [03-flight-gating.md](03-flight-gating.md) |
| 4 | [04-nectar-collection.md](04-nectar-collection.md) |
| 5 | [05-pollination-overlap.md](05-pollination-overlap.md) |
| 6 | [06-harvest-grade.md](06-harvest-grade.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The forage index (temperature bands, rain, wind, bloom, smoke, drought) is live
in colony nectar flow and in the canonical pollination path; honey is harvested,
graded and sold through real tools. `pollinationForageWeather` is dead, and honey
grade is not weather-driven. No High; three Medium, two Low.

## Key sources

`src/farmbench/engine/apiary-quality.ts#forageIndex`,
`#FORAGE_MIN_BLOOM_TEMP_C`, `#FORAGE_MAX_BLOOM_TEMP_C`,
`#FORAGE_OPTIMAL_MAX_TEMP_C`, `#FORAGE_DEARTH_FLOOR`, `#honeyGrade`;
`src/farmbench/engine/bees.ts#updateColony`, `#forageWeatherFactor`,
`#createApiarySystem`; `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`;
`lat.md/livestock.md#Apiary`.
