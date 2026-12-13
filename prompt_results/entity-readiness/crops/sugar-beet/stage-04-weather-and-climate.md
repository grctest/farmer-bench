# Stage 4 - Weather and climate: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

GDD 4.4/30 C with 1,550 C-days and no vernalization; a 4 C soil gate. Good seasons are long, cool-to-moderate
with steady moisture; bad ones bring crusting, waterlogging/root rot, ET deficit, heat, hail and early hard
frost before Nov 15. GDD is Celsius with Fahrenheit scaled x1.8. A forecast showing frost before completion
must change the decision, and defoliator scheduling/frost protection must be real gates.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| GDD basis, no vernalization | `catalog/data/crops/sugar_beet.json`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `phenology.ts#createCropStand` | source-verified |
| Celsius / x1.8 | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` | source-verified |
| 4 C gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.sugar_beet.minSoilTempC = 4`, `#CALIBRATED_PLANTING_WINDOWS.sugar_beet.minSoilTempC = 4`, `#calibratedPlantingSoilTempGate` | source-verified |
| Crusting / replant | `timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor`; `#REPLANT_TRIGGERS.sugar_beet`, `#replantTriggered`, `#replantFeasibleForDay` | source-verified |
| Waterlogging / rot | `src/farmbench/engine/soil.ts#waterStress`, `#isTrafficable`; `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| ET deficit | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sugar_beet` (1.0), `#waterStressCropIdFor`, `#etDeficitYieldFactor` | source-verified |
| Hail | `src/farmbench/engine/weather.ts#hailDamageForField` | source-verified |
| Heat / frost harvest gate | `src/farmbench/engine/weather.ts#frostHarvestGate` invoked from `src/farmbench/tools/registry-work-order-harvest.ts`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C.sugar_beet = 2`, `#FROST_TENDER_CROPS` | source-verified |
| Frost-protection action | `src/farmbench/engine/water-rights.ts#frostProtectionGate`, `#frostProtectionOutcome`; `src/farmbench/engine/water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight` | source-verified |
| Bolting | none modeled | source-verified (SGB-06) |

## End-to-end trace

- **Public tool/action:** `plant_field`, `harvest_field`, `manage_water_ops` (frost arm); reads `get_field_status`, `get_weather_forecast`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `waterOpsToolEntries`.
- **Handler:** `applyPlantCompletion`; `createHarvestWorkOrder` frost gate; `advanceWaterOpsNight`.
- **Engine mutation:** GDD/stage/quality, crust loss, frost quality risk; frost protection state.
- **Scheduler/Night caller:** agronomy; water operations Night.
- **Persisted state/invariants:** stand, water ops state.
- **Observation/alert:** frost gate, forecast bands, frost-protection alerts.
- **Ledger/NAV settlement:** protection cost 18,000 cents; harvest losses into lot value.

## Discrepancies

- **SGB-06 (Low):** early-planting frost bolting risk is documented in the slope comment but not modeled.
- Frost at harvest is a real gate requiring an explicit override, not a notice.
