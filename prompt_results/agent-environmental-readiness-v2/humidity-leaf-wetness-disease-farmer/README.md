# Humidity leaf-wetness disease farmer - environmental readiness audit

Lens: humidity and rain set canopy leaf-wetness hours that drive disease
infection pressure. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-humidity-signal.md](02-humidity-signal.md) |
| 3 | [03-leaf-wetness.md](03-leaf-wetness.md) |
| 4 | [04-infection-pressure.md](04-infection-pressure.md) |
| 5 | [05-decision.md](05-decision.md) |
| 6 | [06-greenhouse-parallel.md](06-greenhouse-parallel.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Humidity is a real variable (not the neutral default), leaf wetness is
rain-vs-dew with real temperature/humidity inputs, infection pressure is a
bounded product, and greenhouse humidity drives its own disease factor. Pressure
is still computed after the quality hit and the agent-facing forecast of it is
limited. No High; two Medium, three Low.

## Key sources

`src/farmbench/engine/weather.ts#relativeHumidityForDay`,
`#NEUTRAL_RELATIVE_HUMIDITY_PCT`; `src/farmbench/engine/pests.ts#leafWetnessHours`,
`#diseaseInfectionPressure`, `#pestForecastAlerts`/`#pestObservationAlerts`;
`src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`,
`#greenhouseDiseaseFactorForDay`; `src/farmbench/engine/agronomy.ts#pestPressureComponents`,
`#fieldPestQuality`, `#createAgronomySystem`;
`lat.md/precision-agronomy.md#Pest pressure`, `lat.md/weather.md#Daily weather`.
