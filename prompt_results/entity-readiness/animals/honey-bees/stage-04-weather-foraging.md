# Stage 4 — Weather and foraging conditions (good and bad)

**Verdict: Fully functional (source-verified).**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `get_observation` publishes weather forecast/observation and apiary projections; `get_apiary_quality` publishes `forageIndex`, `inBloom`, `varroaSeasonFactor`, `droughtSeverity` | `observe.ts#buildObservation`, `foundation.ts#apiaryQuality` | source-verified |
| Reachable | Foraging is computed in `createApiarySystem` for every ticked `state.apiary` entry, with no agent prerequisite | `engine/bees.ts#createApiarySystem` | source-verified |
| Executed | Daily tick resolves `weatherForRunDay`, computes `settlementForageIndex` (temperature/rain/wind/smoke/drought) and passes it to `updateColony` as `forageWeather` | `engine/bees.ts#createApiarySystem`, `engine/apiary-quality.ts#settlementForageIndex` | source-verified |
| Executed | `forageWeatherFactor` is the pollination-flight authority, called through `canonicalPollinationFactor` at the flowering tick and at harvest | `engine/bees.ts#forageWeatherFactor`, `engine/agronomy-field-weather.ts#canonicalPollinationFactor` | source-verified |
| Executed | `apiaryBloomActive(day)` gates the unlinked-colony nectar factor; linked colonies use `bloomBonusForField` (seam field stand) | `engine/bees.ts#apiaryBloomActive`, `apiary-quality.ts#bloomBonusForField` | source-verified |
| Executed | Near-bloom multiplier 1.15 (`near_bloom_placement_factor`) applied via `apiaryPlacementFactor`, then geography factor, persisted as `placementFactor` | `engine/bees.ts#apiaryPlacementFactor` | source-verified |
| Effective | `updateColony` multiplies nectar by `forageWeather` so weather changes persist into `honeyKg`; drought/smoke also drive `smokeTaintPct` and `forageDearthTicks`, which feed `deriveWinterRisk` and honey grade | `engine/bees.ts#updateColony`, `bees-winter-storage.ts` | source-verified |
| Observable | Smoke/fire events, drought and weather are published via observation; `apiaryAlerts` flags "outside calibrated bloom windows" and dearth starvation | `engine/bees.ts#apiaryAlerts` | source-verified |
| Settled | Forage effects flow into honey lot value through harvest, and into pollination settlement `forageScale = clamp(forage, 0.4, 1)` | `engine/bees.ts#createApiarySystem` | source-verified |
| Durable | `forageDearthTicks`, `sitingHazardFactor`, `driftExposureFactor`, `smokeTaintPct` written back into `state.apiary[]` each tick | `invariants-livestock.ts` | source-verified |

## Trace

`weatherForRunDay` → `settlementForageIndex` (weather+smoke+drought) → `updateColony.forageWeather` → `honeyKg += nectarFlow * (pop/10000) * (health/100) * forageWeather`. Bloom is applied once through `bloomMultiplier`, never squared with weather.

## Findings

- None outstanding for this stage. Weather is consequential (honey, pollination, taint, winter risk), not cosmetic.
- Note (cross-cutting, F-04): the varroa season factor also consumes `tMaxC`, so warm-season weather amplifies mite growth.
