# Stage 4 — Weather and climate: good and bad

Verdict: **Partially functional (source-verified).** Weather physics are live; disease/leaf-wetness/humidity never reach a pumpkin pest gate (M-02).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_weather_forecast`, `get_field_status` (`weatherOutlook` band), `end_day`, `manage_work_windows` |
| Reachable | PASS | read-only; work windows cached nightly |
| Executed | PASS | `agronomy.ts#createAgronomySystem` per tick: `gddForDay`, `stageForStandGdd`, `advanceCropStandTick`, `cropWeatherStress` |
| Effective | PARTIAL | GDD (10/32 ≈ 1,100), 12 °C seedbed gate, crusting/replant, waterlogging, ET deficit (`WATER_STRESS_KY.pumpkin`), flowering heat, hail, frost kill all live. Disease/humidity/smoke do not drive a pumpkin consequence (no pest profile) |
| Observable | PASS | predicted flowering, frost-escape projection, flowering heat days, leaf-wetness hours published |
| Settled | PASS | daily quality product → cumulativeQuality → harvest yield and value |
| Repeatable | PASS | seeded weather year, regime and climate state are persistent |

## Complete trace

- GDD: `gddForDay(base 10, tMin, tMax, upper 32)` in `phenology.ts` (Celsius; °F→°C conversion is in units via ×1.8 scaling, not ±32, see `core-primitives.md`), `CALIBRATED_DAILY_GDD` projection.
- Soil-temperature gate: `timing-curves.ts#soilTemperatureGate('pumpkin', 12)`; `calibratedPlantingSoilTempGate`.
- Crusting: `crop-zones.ts#cropWeatherStress` → `crustingEmergenceLossFraction`, `emergedPlants`, `replantTriggered` (threshold 2,678 plants/ac, deadline 155), `replantEconomics`; `CRUSTING_EMERGENCE` alert/`crustingStandFactor` deprecated alias delegates to the same curve.
- Waterlogging/drainage: `soil.ts`, `tile-drainage.ts`, `isTrafficable` and yield impact via daily quality.
- Drought: `yield.ts#WATER_STRESS_KY.pumpkin = { overall: 0.95, 'fruit set': 1.2 }`; `waterStressStageFor('pumpkin','grain_fill') → 'fruit set'`; `etDeficitYieldFactor`. `waterStressFactor` itself is documented advisory-only with no production caller (`timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS`).
- Heat: `timing-curves.ts#FLOWERING_HEAT_RULES.pumpkin` (32 °C, 2 hot days, 3%/day loss, 38 °C kill); applied in agronomy via `floweringHeatYieldFactor` → daily thermal quality.
- Frost: `weather.ts#FROST_CROP_HARDINESS_C.pumpkin = 2`; kill gate `crop-kill-gates.ts#evaluateCropKillGates`.
- Hail: `crop-kill-gates.ts#HAIL_KILL_THRESHOLD`, `HAIL_BACKGROUND_INTENSITY_SHARE`, `weather.ts#hailDamageForField` → field hail damage.
- Flowering date: `phenology.ts#predictedFloweringDayFor` (planting-day projection) and `projectedAnthesisDayPercentiles`; published in field status.
- **M-02 (Medium):** `src/farmbench/engine/pests.ts#PEST_PROFILES` has no entry whose `cropIds` includes `pumpkin`. Therefore `cropWeatherStress` returns `infectionPressure = 0`, `profileForCropState('pumpkin')` is undefined, and leaf-wetness hours / humidity / smoke never reach a pumpkin disease or spray gate. `sprayThresholdBlock` explicitly skips the `SCOUT_REQUIRED` gate when no pest profile exists (`crop-operations` / `field-work-resistance.ts`).

## Outstanding

- No runtime probe of seed-conditioned weather; `weatherYearFor` is declaration-only (L-01).
