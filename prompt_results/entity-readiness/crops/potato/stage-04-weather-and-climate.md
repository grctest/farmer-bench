# Stage 4 - Weather and climate: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Potato GDD is 7.2/29 C with 1,350 C-days and no vernalization; the 7.2 C soil gate applies. Good seasons are
cool with steady rain and no prolonged wet foliage; bad seasons bring post-plant crusting, waterlogging and
tuber rot, ET deficit, heat, hail and humid leaf-wetness hours driving late blight. GDD must be Celsius with
Fahrenheit scaled x1.8, and a blight spray date must be plannable around the flowering forecast. Late
blight/PVY/blackleg windows should be real gates.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| GDD basis, no vernalization | `catalog/data/crops/potato.json`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `phenology.ts#createCropStand` | source-verified |
| Celsius, x1.8 for F | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` | source-verified |
| 7.2 C gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.potato.minSoilTempC = 7.2`, `#CALIBRATED_PLANTING_WINDOWS.potato.minSoilTempC = 7.2`, `#calibratedPlantingSoilTempGate` | source-verified |
| Crusting / replant | `timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor`; `#REPLANT_TRIGGERS.potato` (10,560 / 17,600 / day 125); `#replantTriggered`, `#replantFeasibleForDay` | source-verified |
| Waterlogging / rot | `src/farmbench/engine/soil.ts#waterStress`, `#isTrafficable`; `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| ET deficit | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.potato` (1.1 overall, 1.25 tuber initiation bulking), `#waterStressCropIdFor` maps potato, `#etDeficitYieldFactor` | source-verified |
| Hail | `src/farmbench/engine/weather.ts#hailDamageForField`; `src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` | source-verified |
| Blight humidity/leaf wetness | `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (mean 10-30 C envelope, precip, stage canopy, prior potato seasons) consumed in `src/farmbench/engine/agronomy.ts`; `pests.ts#PEST_PROFILES.potato_late_blight` (leaf-wetness 10 h), `#leafWetnessHours` | source-verified |
| Flowering forecast | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`; blight window `predictedFloweringDay - 10 .. +14` in `get_field_status` | source-verified |
| Blight spray window is a gate | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS.potato`, `#cropSprayWindowAlert`; `crop-quality.ts#potatoBlightProtectantWindow`, `#potatoBlightTimingAdjustment` | source-verified |
| PVY / blackleg | `pests.ts#PEST_PROFILES.potato_pvy`, `#potato_blackleg` (advisory, provisional) | source-verified (POT-06) |
| Heat | upper 29 C caps GDD; no potato heat rule | source-verified (POT-09) |

## End-to-end trace

- **Public tool/action:** `plant_field`, `spray_field`, `harvest_field`; reads `get_field_status`, `get_crop_guide`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; work-window refusal `WORK_WINDOW_CLOSED`.
- **Handler:** `applyPlantCompletion`, per-tick `agronomy`, `applyHarvestCompletion`.
- **Engine mutation:** GDD, stage, quality product, `blightPressure`, leaf wetness/infection pressure, crust loss, hail.
- **Scheduler/Night caller:** agronomy system; work-window Night cache.
- **Persisted state/invariants:** `CropStand`, `field.cropQuality.blightPressure`.
- **Observation/alert:** blight pressure, protectant window with `enablingTool: spray_field`, spray-window alert, weather bands.
- **Ledger/NAV settlement:** losses fold into yield/quality and lot value.

## Discrepancies

- **POT-06 (Medium):** PVY/blackleg are advisory-only; no spray window or grade channel.
- **POT-09 (Low):** no heat rule at tuber bulking.
