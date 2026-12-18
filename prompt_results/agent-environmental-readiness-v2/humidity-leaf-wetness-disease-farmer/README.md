# Humidity leaf-wetness disease farmer - environmental readiness audit

Prompt 17 (`prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md`).
Lens: humidity and rain set canopy leaf-wetness hours that drive disease
infection pressure. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was run in this
re-audit** - no tests, check chain or season simulation; every claim is read
from current `src/` or a committed artifact.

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

Humidity is a real, non-neutral variable; leaf wetness is a continuous
rain-vs-dew function; infection pressure is a bounded, profile-aware product;
and greenhouse humidity drives its own disease factor. But the disease
telemetry is written only on whole-field stands - never on zone stands - while
the shipped mode plants and harvests per zone, so the wetness-driven yield and
grade channel is bypassed on the default path (N1). The one forward-looking
alert is also unreachable by construction and crashes on day 365 (N2/N3).

Counts against the previous audit: **0 resolved, 0 partially resolved,
6 still present, 13 new**. Highest severity: 4 High - M1 (pressure published
after it is priced), N1 (zone-stand telemetry gap), N2 (day-365 crash),
N3 (single-day degree-day scaling). No Critical.

## Key sources

`src/farmbench/engine/weather.ts#relativeHumidityForDay`,
`#NEUTRAL_RELATIVE_HUMIDITY_PCT`, `#fieldWeather`, `#weatherForRunDay`;
`src/farmbench/engine/pests.ts#leafWetnessHours`,
`#diseaseInfectionPressure`, `#pestAdvisoryPressure`,
`#pestObservationAlerts`, `#pestTreatmentDecision`;
`src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`,
`#pestProfileDisclosure`;
`src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`,
`#greenhouseDiseaseFactorForDay`, `#greenhouseSettlementDiseaseFactor`;
`src/farmbench/engine/agronomy.ts#pestPressureComponents`,
`#fieldPestQuality`, `#createAgronomySystem`;
`src/farmbench/engine/crop-zones.ts#cropWeatherStress`,
`#advanceZoneTick`, `#withStandTelemetry`;
`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`;
`lat.md/precision-agronomy.md#Pest pressure`, `lat.md/weather.md#Daily weather`,
`lat.md/crops.md#Greenhouse climate and IPM`, `lat.md/spatial-realism.md#Field zones`.
