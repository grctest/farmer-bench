# Bee-foraging-weather farmer - environmental readiness audit

Lens: rain, wind and temperature gate bee flight and nectar collection, cutting
honey gain. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run, provider or runtime probe
was executed for this re-audit; every disposition below is static evidence from
`src/`, catalogs, `lat.md/` and committed artifacts.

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

**Partially ready.** The forage gate is live and consequential in the colony
tick - `forageIndex` multiplies nectar flow in `updateColony` - and the
`canonicalPollinationFactor` path is live at the flowering, harvest and
observation gates. But the three published forage readouts disagree with the
tick and with each other (one is computed from fabricated default weather),
honey grade never sees foraging weather, and several settlement multipliers are
applied twice. One High, fifteen Medium, nine Low; no Critical. The
`bee-foraging-weather-farmer` counterfactual exists in the committed lens set,
but it is a synthetic lot-value patch rather than a weather-driven run.

## Key sources

`src/farmbench/engine/apiary-quality.ts#forageIndex`,
`#FORAGE_MIN_BLOOM_TEMP_C`, `#FORAGE_MAX_BLOOM_TEMP_C`,
`#FORAGE_OPTIMAL_MAX_TEMP_C`, `#bloomBonusForField`, `#BLOOM_CROPS`,
`#apiaryObservationProjection`, `#honeyGrade`;
`src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony`,
`#forageWeatherFactor`, `#pollinationFactor`;
`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`;
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`lat.md/livestock.md#Apiary`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`.
