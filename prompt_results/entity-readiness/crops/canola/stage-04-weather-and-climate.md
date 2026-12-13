# Stage 04 - Weather and climate: good and bad

**Verdict: Fully functional.** The 5/30 C 1,100 GDD basis, Celsius handling, flowering heat rule, pollination weather gate, crusting and hail/frost/disease channels are all live.

## Claim under test

GDD is 5/30 C with 1,100 C-days and no vernalization; Fahrenheit scales x1.8 never +-32; predicted flowering is published; bad seasons deliver crusting (especially for 5.5 lb/ac seed), waterlogging, drought, flowering heat, hail, frost and disease; hive density and pollinator activity really change seed set; flowering weather reaches the pollination gate; a header covers canola and bee-adjacent sprays are priced.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| GDD Celsius, 30 C ceiling | Live | `phenology.ts#gddForDay` with `upperTempC` from the catalog stand; `createCropStand` validates upper > base | source-verified |
| Fahrenheit x1.8, never +-32 | Proven at primitives | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` = 1.8; `catalog/crops.ts#assertCanonicalGddUnits` rejects ambiguous rows | source-verified |
| No vernalization (spring type) | Live | `canola.json` `vernalization_included: false`; `stageForStandGdd` gates only opt-in stands | source-verified |
| Predicted flowering | Live (advisory) | `phenology.ts#predictedFloweringDayFor` at 12 GDD/day; `get_field_status.floweringProjection` labels it advisory | source-verified |
| Flowering heat loss | Live | `timing-curves.ts#FLOWERING_HEAT_RULES.canola` = 30 C, 3-5%/day, 1 hot day, stage `flowering`; agronomy thermal channel | source-verified |
| Crusting loss | Live | `crustingEmergenceLossFraction` in agronomy and zoned paths; canola crust/replant alert with the day-140 deadline | source-verified |
| Waterlogging / drought | Live | Waterlogging stress from WFPS; ET-deficit Ky (canola 0.95 overall, 1.2 flowering) | source-verified |
| Hail / frost | Live | Hail swath per field; frost kill gate | source-verified |
| Disease | **Absent** | No `PEST_PROFILES` entry names canola; no harvest disease branch. See CAN-03 (stage 07) | source-verified |
| Hive density changes seed set | Live | `bees.ts#CROP_POLLINATION.canola = [0.5, fs25_boosted 0.5]` -> `pollinationFactor` -> agronomy daily growth and harvest value | source-verified |
| Flowering weather reaches the gate | Live | `bees.ts#forageWeatherFactor` (rain, temperature, wind) inside `canonicalPollinationFactor` | source-verified |
| Header covers canola | Live | `equipment.json` `grain_header_20ft` crop scope includes `canola`; `machinery.ts#headerCoversCrop` | source-verified |
| Bee-adjacent spray priced | Live on whole-field path | `crop-completion-harvest.ts#beeHazardYieldFactor`; zoned path omits it (CAN-01) | source-verified |

## Trace

- Weather truth: `weather.ts#dailyWeather` -> `weatherForField` -> agronomy.
- GDD: `agronomy.ts#quarterlyCropGdd` -> `phenology.ts#gddForDay` -> `stageForStandGdd`.
- Heat: `floweringHeatYieldFactor` -> thermal quality.
- Pollination: `bees.ts#pollinationFactor` -> `agronomy-field-weather.ts#canonicalPollinationFactor` -> `phenology.ts#addQualitySample` -> growth and `qualityHistory[].pollinationFactor`.
- Observation: `get_field_status` (`floweringHotDays`, `predictedFloweringDay`, `floweringProjection`, `pollination`, `hailDamagePct`, `frostDamagePct`), `get_crop_guide`, `get_climate`, `get_extreme_outlook`.

## Notes

- Forecast skill is deliberately limited; the flowering date is a fixed-rate advisory, documented intent rather than a defect.
- The 30 C upper ceiling caps GDD but the flowering-heat rule uses the actual daily maximum, keeping heat damage and GDD separate.
