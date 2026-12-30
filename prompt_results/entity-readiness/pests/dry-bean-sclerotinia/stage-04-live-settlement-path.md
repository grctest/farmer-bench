# Stage 4 — Live settlement path

**Stage verdict: Partially functional.** The whole-field pressure reaches persisted stand state and harvest settlement. A zoned field never receives the telemetry, so its settlement is neutral (SCL-03).
Evidence: source-verified.

## Whole-field trace (end to end)

1. **Pressure accumulator** — `advancePestPressure` (`src/farmbench/engine/pests.ts:87`) called from `agronomy.ts:966` via `pestPressureComponents` (`agronomy.ts:928`), seeded by `seed:fieldId:cropId` and `pestWeatherGrowthFactor`.
2. **Weather infection** — `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:2000`) calls `diseaseInfectionPressure` (`crop-zones.ts:2083-2100`) with the stand's accumulated GDD, that day's `leafWetnessHours`, stage canopy susceptibility and same-crop history inoculum. A recent fungicide multiplies the infection by 0.3.
3. **Persisted state** — `agronomy.ts:1694-1790` adds `infectionPressure` to the disease pressure used by `profileForCropState`, `fieldPestQuality`, `fieldPestSuppression` and `pestProfileIdsForPressure`; `agronomy.ts:2013-2015` emits `{ infectionPressure, leafWetnessHours }`, and `withStandTelemetry` (`crop-zones.ts:1949-1960`) writes it onto `field.cropStand`.
4. **Night settlement stamp** — `agronomy.ts:2104-2116` stamps `cropQuality.settledPestProfileId = settledProfile.id` on Night phases only.
5. **Harvest** — `applyHarvestCompletion` (`crop-completion-harvest.ts:1283-1294`) calls `sclerotiniaHarvestSettlement` for `dry_bean` and `sunflower`, which computes `sclerotiniaDiseasePressure({infectionPressure, leafWetnessHours})`, `untreatedFactor = diseaseSeverityYieldFactor(pressure, 0.25)`, and the protectant branch.
6. **Settlement economics** — `crop-completion-harvest.ts:1465-1484`: `pestSettlementEconomics` books the profile's cost/efficacy/loss band; `diseaseFactor` multiplies `settledValueFactor` (`crop-completion-harvest.ts:1445-1457`) and the amount is persisted on the harvested lot. `pestSettlementEconomics` is excluded from `pestValueFactor` when the profile is a disease, avoiding double-counting with `diseaseFactor`.

## Zoned gap (SCL-03)

The zoned branch in `agronomy.ts:2124-2365` computes `zonePressure` from `pestPressureComponents` and calls `fieldPestQuality` (`agronomy.ts:2228-2290`) with that pressure and **no** `infectionPressure` argument. `advanceAllZones` does not write `infectionPressure` or `leafWetnessHours` to zone stands; only `withStandTelemetry` writes them, and it runs on the field-level `cropStand` before the zoned branch (`agronomy.ts:2114`). At zoned harvest (`crop-zone-commit.ts:617-630`) `sclerotiniaHarvestSettlement` receives the zone stand whose `infectionPressure` is `undefined`, so `sclerotiniaDiseasePressure` returns 0 and `diseaseValueFactor` stays 1.

The public `define_management_zones` tool (`advanced-systems.ts:2767`) lets an agent create zones, so this is reachable rather than theoretical.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Executed | freestanding `advancePestPressure` feeds the field pressure | `agronomy.ts:966` | source-verified | pass |
| Executed | infection pressure is computed by weather | `crop-zones.ts:2083-2100` | source-verified | pass |
| Effective | infection reaches `cropStand` | `agronomy.ts:2013-2015`, `crop-zones.ts:1949` | source-verified | pass |
| Effective | harvest consumes the persisted pressure | `crop-completion-harvest.ts:1283-1294` | source-verified | pass |
| Effective | zoned harvest consumes persisted pressure | `crop-zone-commit.ts:617-630` + no zone telemetry | source-verified | **fail (SCL-03)** |
| Durable | settlement profile id survives Night | `agronomy.ts:2104-2116` | source-verified | pass |

## Observation link

`get_field_status` (`observe-views.ts:5037-5050`) publishes `sclerotiniaPressurePct` from the persisted stand; the `crop:head_rot` alert (`observe-alerts.ts:1668-1686`) and the `crop:spray_window` alert (`observe-alerts.ts:1691-1705`) both consume the same persisted values.
