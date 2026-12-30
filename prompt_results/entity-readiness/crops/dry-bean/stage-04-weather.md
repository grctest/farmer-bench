# Stage 4 — Weather and climate: good and bad seasons

## Scope

Verify the 10/30 °C GDD basis, the 10 °C soil-temperature gate, crusting/replant
mechanics, ET water stress, flowering heat, hail, Sept rain on a mature crop, smoke and
humidity as live Sclerotinia/spray inputs, and the Celsius/Fahrenheit degree-day rule.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| GDD base 10, upper 30, 1,100 target | source-verified | `dry_bean.json#gdd`; `src/farmbench/engine/phenology.ts#gddForDay` |
| Fahrenheit °F-days scale ×1.8, no offset | source-verified | `src/farmbench/core/units.ts#fahrenheitDaysToCelsiusDays` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY`) |
| Soil-temperature gate 10 °C | source-verified | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.dry_bean.minSoilTempC`, `#soilTemperatureGate`, `#calibratedPlantingSoilTempGate` |
| Crusting emergence loss / stand factor | source-verified | `timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor` (deprecated wrapper) |
| Replant trigger + economics | source-verified | `timing-curves.ts#replantTriggered`, `#replantEconomics`; consumed in `registry-work-order-planting.ts` and `crop-zones.ts` |
| ET deficit via Ky table for dry bean | source-verified | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (`dry_bean: { overall: 0.9, 'pod set': 1.15 }`) |
| Stage mapping to "pod set" | source-verified | `yield.ts#waterStressStageFor` (dry_bean grain_fill → pod set) |
| `waterStressFactor` is advisory only | source-verified | `yield.ts#waterStressFactor` — the live path is `etDeficitYieldFactor` |
| Flowering heat rules | source-verified | `timing-curves.ts#FLOWERING_HEAT_RULES`, `#floweringHeatYieldFactor`; `crop-kill-gates.ts` |
| Hail swath and kill threshold | source-verified | `weather.ts#hailDamageForField`, `crop-kill-gates.ts#HAIL_KILL_THRESHOLD` |
| Predicted flowering day published | source-verified | `phenology.ts#predictedFloweringDayFor` (CALIBRATED_DAILY_GDD advisory) |
| Smoke / work windows gate | source-verified | `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `#SMOKE_RESTRICT_INDEX`, `#workWindowGate` |
| Sclerotinia spray window | source-verified | `pests.ts#CROP_SPRAY_WINDOWS.dry_bean`, `#cropSprayWindowAlert`; `crop-quality.ts#sclerotiniaTimingGrade` |
| Rainfall-driven wet-harvest risk | source-verified | `field_rewet_pct_per_mm` 1.1 in `grain-handling.json`; `harvest-moisture.ts#estimateFieldHarvestMoisturePct` |

## Trace

- **Exposed / Reachable** — `get_field_status` publishes the outlook; weather forecast
  tools and `get_crop_guide` give planting dates; `manage_work_windows` read.
- **Executed** — agronomy tick accrues GDD only when trafficable and the thermal gate is
  open; `crop-kill-gates` evaluates frost/drown/hail/flowering heat.
- **Effective** — ET deficit multiplies the stand, flowering heat and hail reduce stand
  and yield, rain rewets a mature crop toward the 22 % gate, smoke restricts spraying.
- **Observable** — `waterStressKy` readout (`agronomy.ts#waterStressKyDiagnostics`),
  `waterStressKyStage`, `predictedFloweringDay`, `sclerotiniaPressurePct` are published.
- **Settled and durable** — stress is folded into the stand's per-day quality product and
  persisted through the Night roll.

## Verdict

**Fully functional** (source-verified). No runtime probe.
