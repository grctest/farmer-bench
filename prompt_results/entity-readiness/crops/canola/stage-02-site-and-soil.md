# 2. Site and soil: best and worst ground

## Scope

Soil-class yield multiplier, `phQualityFactor`, trafficability, compaction, stone penalty, per-field weather variation, two-year rotation interval, `rotationPathogenPressure`, the legume-credit boundary, and hive visibility.

## Run identity

Seed `1`, ruleset `standard`, `buildStartingState` (40-acre `F-001`), 365 days. Source-verified only; no runtime probe.

## Evidence matrix

| Gate | Public tool / schema | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Soil-class ceiling | planting `plant_field` (`field_work`, phase `*`) | any field | `crop-completion.ts#applyPlantCompletion` → `soilClassYieldMultiplier(field.soilClass)` × `yieldPotential` | `field.soilCeiling.ceilingMult`; `stand.yieldPotentialPerAcre` | yield ceiling → harvest lot | source-verified |
| pH | `fertilise_field` lime, `get_field_status`, `get_nutrient_status` | `M/A/E` | `agronomy.ts` nightly `phQualityFactor(cropNutrients.soil.ph)`; `get_nutrient_status` sufficiency rows | `field.soil.ph`, `stand.qualityHistory` daily product | quality factor → harvest yield | source-verified |
| Trafficability | `plant_field` / `spray_field` / `harvest_field` | refused unless `trafficOverride:true` | `soil.ts#isTrafficable` / `soilTrafficabilityReason`; `field-work.ts` booking gate | `field.soil.saturation`, frozen; `get_field_status.trafficabilityReason` | forced work pays mud wear/fuel | source-verified |
| Compaction | tillage/spray/harvest settlement | `manage_field`/`till` orders | `compactionAfterPass`; agronomy freeze-thaw relief | `field.compaction`; `fields` invariant | affects establishment/yield | source-verified |
| Stone penalty | harvest settlement | combine/haul path | `soil-grading.ts#stoneQualityFactor`; canola in `STONE_SENSITIVE_CROPS` and 0.7 oilseed multiplier | `field.stoneStatePct`; lot grade/value | grade/value dock | source-verified |
| Per-field weather | `get_climate`/`get_field_status` | observation | `weather.ts#weatherForField` / `fieldWeatherProfileForField`; agronomy tick | per-field weather used in stress/crusting | harvest/moisture | source-verified |
| Rotation interval | `plant_field` accepts but penalises | planting completion | `field-history.ts#rotationAcceptance` (canola interval 2 → penalty; always accepted); `crop-quality.ts#ROTATION_INTERVAL_YEARS.canola=2` | `field.fieldHistory` (4 seasons), `initialQuality` | penalty via `plantingRotationQuality` | source-verified |
| Pathogen pressure | `get_field_status` | observation | `crop-quality.ts#rotationPathogenPressure` (host group `sclerotinia`, interval 2) | `field.cropHistory` → quality factor; `get_field_status.rotationPathogenPressure` | quality factor → yield | source-verified |
| Legume credit boundary | `get_field_status` advisory | observation | `crop-quality.ts#rotationQualityCreditEligibleSuccessor('canola') === false`; `refinedRotationQualityFactor` and `field-history.ts#legumePredecessorQualityCredit` gate on it | no +2% for canola after soybean/alfalfa/cover_mix | settlement excludes bonus | source-verified (advisory exception: CAN-A04) |
| Hives visible | `manage_bees`, `get_field_status` | bee tool | `bees.ts#requiredHivesPerAcre`, `pollinationHiveDeficit`; `pollination-crops.ts` canola 0.5 hives/ac | `state.apiary`, `apiaryContracts`; pollination block with `enablingTool` | pollination yield ±7.5% | source-verified |

## Trace

`plant_field` values the crop through `soilClassYieldMultiplier` (at planting, persisted in `soilCeiling` and `yieldPotentialPerAcre`). The nightly agronomy pass reads soil pH/nutrients and folds a daily quality product; trafficability blocks booking unless overridden and is explained by `get_field_status`. Stone state lowers canola grade/value at harvest via `stoneQualityFactor` with the 0.7 oilseed sensitivity. `rotationAcceptance` enforces the 2-year interval as an economic penalty (`0.12` interval component plus consecutive penalty), `rotationPathogenPressure` adds host-group inoculum (canola shares Sclerotinia with sunflower/dry bean), and `rotationQualityCreditEligibleSuccessor` explicitly excludes the +2% legume quality credit for canola. The field view publishes rotation pressure and the hive requirement.

## Findings

- CAN-A01 (High): `get_field_status.sclerotiniaPressure` is `null` and no canola disease pressure accrues, because the crop is absent from `PEST_PROFILES`/`sclerotiniaHostCropIds`.
- CAN-A04 (Medium): the `nutrientAdvice.credits` advisory still reports a preceding-legume credit for canola.
- CAN-A07 (Low): catalog-less fallback price differs (affected economics, not soil).

## Verdict

**Partially functional.** Soil, trafficability, rotation interval, pathogen host group and legume exclusion are source-wired; the disease-profile readout and the advisory credit are incomplete. No runtime probe.
