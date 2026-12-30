# Stage 4 — Weather and climate: good and bad

## Verdict: Partially functional (source-verified)

GDD (Celsius, 6.7/38/1,200), flowering heat, frost, hail, drought, crusting
and pollination weather all reach persisted state. The pollination boost has
live callers at the flowering tick and at harvest. The weather stage is held
back by the missing hire-in hive path (F-03), the missing pre-bloom
pollination readout (F-07), and a catalog water-peak / Ky-stage mismatch
(F-12).

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| GDD Celsius basis | `get_crop_guide` | `gddForDay` caps at `upper_c` 38 | agronomy tick | `stand.gddAccrued` | stage/GDD | maturity gate | `engine/phenology.ts#gddForDay` | source-verified |
| °F-days ×1.8 | docs / units | `GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`, `fahrenheitDaysToCelsiusDays` | — | — | — | — | `core/units.ts#fahrenheitDaysToCelsiusDays` | source-verified |
| Flowering forecast | `get_field_status` | `predictedFloweringDayFor` publishes date | observation | `stand.predictedFloweringDay` | `floweringProjection` (advisory) | — | `engine/phenology.ts#predictedFloweringDayFor` | source-verified |
| Flowering heat | `get_field_status` | `floweringHeatYieldFactor` (36/40 °C rule) via kill gates | agronomy night | `stand.floweringHotDays` | `floweringHotDays` | `thermalQuality` | `engine/timing-curves.ts#floweringHeatYieldFactor`, `engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| Frost kill / frost escape | `get_field_status` | `frostEscapeProjectionFor` | night | `stand.frostDamagePct` | `frostEscape` | `thermalQuality` | `engine/phenology.ts#frostEscapeProjectionFor` | source-verified |
| Crusting / emergence | `get_field_status` | `crustingEmergenceLossFraction`, `replantRecommended` | post-plant tick | `stand.crustLossPct` | replant alert | stand population | `engine/timing-curves.ts#crustingEmergenceLossFraction` | source-verified |
| Hail damage | `get_field_status` | `HAIL_KILL_THRESHOLD`, hail replant recommendation | night | `stand.hailDamagePct` | `hailReplantRecommended` | quality / kill gate | `engine/crop-kill-gates.ts#HAIL_KILL_THRESHOLD` | source-verified |
| Hive density → seed set | `get_field_status`, guide | `canonicalPollinationFactor` → `pollinationFactor` on flowering tick and harvest | agronomy + harvest completion | `qualityHistory[].pollinationFactor` | `pollination.factor`, `shortfallPct`, `hivesRequired` | harvest `harvestPollination` multiplier | `engine/bees.ts#pollinationFactor`, `engine/crop-completion-harvest.ts#harvestPollinationValueFactor` | source-verified |
| Flowering weather | `get_field_status` | `forageWeatherFactor` from rain/temp/wind; `canonicalPollinationFactor` | flowering tick | `pollinationFactor` | same | same | `engine/bees.ts#forageWeatherFactor` | source-verified |
| Bee-adjacent spray | `spray_field` + `get_field_status` | `harvestBeeHazardFactor` → `beeHazardYieldFactor` | harvest completion | `harvestReport.beeHazardLoss` | `bloomSprayHiveRisk` | value factor | `engine/crop-completion-harvest.ts#harvestBeeHazardFactor` | source-verified |
| Header scope | `harvest_field` | `equipment.json` corn header scope includes `sunflower`; `headerCoversCrop` | harvest work order | header scope | order refusal if incompatible | `headerMismatchOutcome` | `engine/machinery.ts#headerCoversCrop` | source-verified |
| Water stress peak | `get_field_status` | `WATER_STRESS_KY` (sunflower overall 0.85, flowering 1.15) | agronomy ET deficit | `stand.etDeficitFactor` | `waterStressKy` | `waterQuality` | `engine/yield.ts#WATER_STRESS_KY` | source-verified |

## End-to-end trace

- **GDD.** `gddForDay(baseTempC, tMinC, tMaxC, upperTempC)` computes
  `(min(tMax, upper) + max(tMin, base))/2 − base` floored at 0. Sunflower's
  catalog basis is 6.7/38/1,200, primary source Celsius; the Fahrenheit
  degree-day helper multiplies by 1.8 and never applies a 32 offset. GDD
  accrues only while the seedbed is trafficable and the thermal gate is open.
- **Flowering date.** `predictedFloweringDayFor` produces a planting-day
  projection at `CALIBRATED_DAILY_GDD = 12` or a weather series; the field
  observation labels it advisory and publishes the assumed rate.
- **Heat.** `evaluateCropKillGates` reads `FLOWERING_HEAT_RULES.sunflower`
  (threshold 36 °C, min/max loss 2–4%/day, kill 40 °C, stage `flowering`) and
  `floweringHeatYieldFactor` reduces the thermal channel; hot days accumulate
  only in the night phase.
- **Pollination.** `CROP_POLLINATION.sunflower = [0.5 hives/ac, fen 0.5]`.
  `pollinationFactor` computes `1 + 0.15 × 0.5 × (2 × coverage × forage − 1)`
  clamped to `[0.925, 1.075]`; `forageWeatherFactor` prices rain (up to 75%
  loss), wind (up to 60%), and temperature. Both `agronomy` at flowering and
  `harvestPollinationValueFactor` at harvest call the same authority with the
  same effective hive count, so a hive actually placed changes the harvest
  value multiplier (max ±7.5% of yield value). This is a real seed-set
  effect, not a notice.
- **Spray/hive conflict.** `bloomSprayHiveRisk` advertises the risk and
  `harvestBeeHazardFactor`/`beeHazardYieldFactor` price an insecticide
  completed at bloom with foraging hives present (loss applied to the harvest
  value factor and stamped `harvestReport.beeHazardLoss`).
- **Weather damage.** Crusting, hail, frost, drought/ET deficit and heat are
  all consumed in `agronomy`'s daily quality product; `replantRecommended` and
  `hailReplantRecommended` are published.
- **Header scope.** `equipment.json` `corn_header_8row` has `crop_scope`
  including `sunflower`, so `headerCoversCrop` accepts it; an incompatible
  header is refused at order creation with `IMPLEMENT_INCOMPATIBLE`.

## Findings (this stage)

- F-03 (High): no hired-hive/rent-in path. The `fs25_boosted` boost is
  reachable only through an owned apiary.
- F-07 (Medium): hive requirement published only once the stand is flowering.
- F-12 (Medium): catalog `water_sensitivity_peak: 'seed fill'` is not mapped
  in `WATER_STRESS_KY` (sunflower maps `flowering` 1.15, `grain_fill` falls
  back to `overall` 0.85).

## Stage conclusion

Weather, heat, frost, drought and pollination physics are wired. The hive
decision cannot be completed by a sunflower-only operation, and the published
water-peak phrase disagrees with the Ky stage map.

