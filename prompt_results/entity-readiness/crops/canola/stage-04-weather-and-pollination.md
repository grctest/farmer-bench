# 4. Weather and climate: good and bad

## Scope

GDD 5/30/1,100, Celsius vs Fahrenheit scaling, flowering forecast, crusting, waterlogging, drought, flowering heat, hail/frost, `fs25_boosted` pollination at flowering, hive density, foraging weather, `beeHazardYieldFactor` and header scope.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| GDD basis | agronomy tick; `get_crop_guide` | automatic | `phenology.ts#gddForDay` base 5 / upper 30; catalog 1,100 | `stand.gddAccrued`; `get_field_status.gddAccrued` | stage → maturity | source-verified |
| Fahrenheit scale | units | library | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8` (scale only, no offset) | n/a | n/a | source-verified |
| Flowering forecast | `get_field_status` | observation | `phenology.ts#predictedFloweringDayFor`; advisory label | `stand.predictedFloweringDay`; `floweringProjection` (`advisory:true`) | planning-only | source-verified |
| Crusting / replant | `get_field_status`, `get_replant_advice`, field alerts | observation | `crop-zones.ts#cropWeatherStress` (`crustingEmergenceLossFraction`, `replantTriggered`); `observe-alerts.ts#canolaCrustAlertDeadlineRunDay` | `stand.crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended` | emergence loss lowers stand/yield | source-verified |
| Waterlogging / drought | agronomy tick | automatic | `soil.ts#isTrafficable`, `updateSoilWithFlux`; `yield.ts#WATER_STRESS_KY` (canola 0.95 / flowering 1.2); `agronomy.ts#waterStressKyDiagnostics` | `stand.etDeficitFactor`, `waterStressKy` in field status | ET-deficit yield factor | source-verified |
| Flowering heat | agronomy tick | automatic | `timing-curves.ts#FLOWERING_HEAT_RULES.canola` (30 °C, 3–5%/day, kill 38 °C) and `floweringHeatYieldFactor` | `stand.floweringHotDays`; `get_field_status` | yield factor / kill gate | source-verified |
| Hail / frost | agronomy tick, harvest gate | automatic | `crop-kill-gates.ts#evaluateCropKillGates`; `weather.ts#FROST_CROP_HARDINESS_C`; `timing-curves.ts#floweringHeatYieldFactor` | `hailDamagePct`, `frostDamagePct`, `deathCause` | kill/replant/quality | source-verified |
| Pollination boost | agronomy flowering tick + harvest | automatic | `bees.ts#pollinationFactor` via `canonicalPollinationFactor`: `1 + 0.15×0.5×(2×coverage×forage−1)` | `stand.qualityHistory[].pollinationFactor`; `get_field_status.pollination` | ±7.5% yield; `pollinationDeficit` alert | source-verified |
| Hive requirement | `manage_bees`, `get_field_status` | bee tool | `bees.ts#requiredHivesPerAcre` (0.5/ac) and `pollinationHiveDeficit` | `state.apiary` + `apiaryContracts`; `hivesEffective` vs `hivesRequired` | deficit lowers realized factor | source-verified |
| Bee-adjacent spray | `spray_field` | `M/A/E` | `crop-quality.ts#beeHazardYieldFactor`; `crop-completion-harvest.ts#harvestBeeHazardFactor`; `bloomSprayHiveRisk` | spray record; `beeHazardLoss`; `get_field_status.pollination.bloomSprayHiveRisk` | yield/grade loss | source-verified |
| Header scope | `harvest_field` `headerId` | `*` | `equipment.json#grain_header_20ft.crop_scope` includes `canola`; `machinery.ts#headerCoversCrop` | `order.effectData.headerMismatch` | mismatch loss/dockage | source-verified |

## Trace

GDD accrues on trafficable days only, base 5 / upper 30, to 1,100. The agronomy tick samples ET deficit against the canola Ky table, folds flowering heat and kill gates, and during the `flowering` stage computes `canonicalPollinationFactor` from effective hives (on-farm + rented) and foraging weather (rain/temperature/wind). The same factor is recomputed at harvest, so a hive placed at bloom has one consistent effect. A spray during bloom with hives present creates a `beeHazardLoss` and lowers yield at harvest, and the field status publishes `bloomSprayHiveRisk` and the hive shortfall with `enablingTool: 'manage_bees'`. This is a real yield channel, not a notice.

## Findings

- CAN-A01 (High): the disease channel is dark; humid flowering weather cannot produce Sclerotinia pressure for canola.
- CAN-A03 (Medium): storage heating is not covered here but is the analogous "proactive alert missing" gap for the post-harvest climate path.

## Verdict

**Partially functional.** GDD, crusting, water stress, heat, hail/frost and live hive pollination are source-wired; the disease path is missing. No runtime probe.
