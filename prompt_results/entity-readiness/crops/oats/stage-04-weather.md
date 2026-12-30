# Stage 04 — Weather and climate: good and bad

## Scope checked

Celsius GDD basis 4.4 / cap 29 / 1,100 with no vernalization; GDD F→C scaling of 1.8
with no 32 offset; `predictedFloweringDayFor`; small-grain Ky at boot–anthesis; drought,
crusting/replant, flowering heat, hail, frost and disease; soil-temperature planting gate;
mould risk in a cool wet harvest.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| GDD accumulation | agronomy tick | every stand | `gddForDay(base 4.4, upper 29)`; `advanceCropStandTick` | `cropStand.gddAccrued`, `qualityHistory` | `get_field_status` | `engine/phenology.ts#gddForDay`, `advanceCropStandTick` | source-verified | Pass |
| F→C degree-day scaling | units | — | `fahrenheitDaysToCelsiusDays` × 1/1.8; no ±32 | — | — | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` | source-verified | Pass |
| Flowering forecast | `get_field_status` | read-only | `predictedFloweringDayFor` on stand creation | `cropStand.predictedFloweringDay` | field status | `engine/phenology.ts#predictedFloweringDayFor` | source-verified | Pass — advisory, grounded in GDD target |
| Drought Ky | agronomy/yield | — | `WATER_STRESS_KY.small_grain` + `waterStressStageFor` → `boot_anthesis` 1.3; `etDeficitYieldFactor` | daily quality | `waterStressKyDiagnostics` / `etWaterQualityFactor` | `engine/yield.ts#WATER_STRESS_KY`, `agronomy.ts#waterStressKyDiagnostics` | source-verified | Pass |
| Crusting / replant | agronomy | per-field | `crustingEmergenceLossFraction`, `replantTriggered`, `replantRecommended` | stand `crustLossPct`, `replantRecommended` | `get_field_status` / alerts | `engine/crop-zones.ts:2023`, `agronomy.ts:1644` | source-verified | Pass |
| Flowering heat | kill gates | agronomy/harvest | `floweringHeatYieldFactor` in `crop-kill-gates.ts` | daily quality / kill | field status | `engine/timing-curves.ts#floweringHeatYieldFactor` | source-verified | Pass |
| Frost | kill gates | agronomy | `FROST_CROP_HARDINESS_C.oats = -5`; `frostKillFactor` | stand kill/failure | field status / alerts | `engine/weather.ts#FROST_CROP_HARDINESS_C`, `crop-kill-gates.ts` | source-verified | Pass |
| Hail | field weather | per-field | `hailDamageForField` / `hailSwathIntensity` | daily quality | field status | `engine/weather.ts#hailDamageForField` | source-verified | Pass |
| Disease | `scout_field` / spray | `PEST_PROFILES` lookup | no oats profile → no disease pressure and no scouting gate | — | — | `engine/pests.ts#PEST_PROFILES`, `field-work-resistance.ts#sprayThresholdBlock` | source-verified | **Defect F-03** |
| Soil-temp gate | `plant_field` | planting phases | `soilTemperatureGate`/`calibratedPlantingSoilTempGate`; `COLD_SEEDBED_ZERO_YIELD` only at zero germination | stand seed quality | warning + order data | `registry-work-order-planting.ts#plantingSeedbedAssessment` | source-verified | Pass — warns early, blocks frozen |
| Mould note vs storage risk | `manage_storage` / Night | grain lot | `mycotoxinCoefficientForProfile` raises oats mould risk (32 lb/bu, 12–13%) | lot `mycotoxinRiskIndex` | `siloHeatingRisk`, `mycotoxinRiskIndex` | `engine/drying.ts#mycotoxinCoefficientForProfile`, `mycotoxinRiskIndex` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — weather reaches agents through the field status, forecast band and
   `get_extreme_outlook`; disease/scouting is exposed via `scout_field`.
2. **Reachable** — the agent reads forecast and GDD-driven stage before planting and
   before harvest; a frozen seedbed is rejected with a specific code.
3. **Executed** — the agronomy system advances the stand each tick using `gddForDay`
   and stage gates; kill gates run in `crop-kill-gates.ts`.
4. **Effective** — GDD base 4.4 makes oats viable on cool sites; drought at flowering
   hits boot–anthesis Ky 1.3; flowering heat, frost and hail reduce yield; the oats
   low-test-weight profile raises the mould coefficient in storage.
5. **Observable** — `get_field_status` publishes stage, GDD, predicted flowering,
   water/nitrogen stress and weather outlook; alerts name `scout_field` where applicable.
6. **Settled/durable** — daily quality and GDD history persist across ticks; harvest
   settlement reads the accumulated quality product.
7. **Repeatable** — the per-day stand advance and quality fold re-run each season.

## Assessment

Source-verified, except the small-grain disease path is missing for oats (F-03). The
cool-season GDD base, frost hardiness, crusting/replant and mould coefficient are all
live rather than documentation-only.
