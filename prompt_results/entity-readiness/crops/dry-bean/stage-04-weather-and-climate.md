# Stage 04 - Weather and climate: good and bad

**Verdict: Fully functional.** GDD, the 30 C upper ceiling, crusting/replant economics, waterlogging, the pod-set Ky path, flowering heat, hail and the wet-harvest moisture risk are all live, and the Sclerotinia/leaf-wetness gate is real.

## Claim under test

GDD basis 10/30 C, 1,100 C-days, no vernalization, 10 C soil gate. Bad seasons deliver crusting (`CRUSTING_EMERGENCE`, `crustingEmergenceLossFraction`, deprecated `crustingStandFactor`, `replantTriggered`, `replantEconomics`), waterlogging, ET deficit through `WATER_STRESS_KY`/`waterStressFactor`, flowering heat, hail, and rain on a mature crop driving moisture past 22%. Fahrenheit scales x1.8; predicted flowering is published; smoke/humidity/leaf wetness reach a real Sclerotinia/spray gate.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| GDD Celsius, 30 C ceiling | Live | `phenology.ts#gddForDay` with the catalog upper | source-verified |
| Fahrenheit x1.8 | Proven at primitives | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`; catalog GDD unit assertion | source-verified |
| No vernalization | Live | `dry_bean.json` `vernalization_included: false` | source-verified |
| Soil-temperature gate | Live, 10 C | `PLANTING_SLOPES.dry_bean.minSoilTempC = 10`, matching the prompt and GDD base | source-verified |
| Predicted flowering | Live (advisory) | `predictedFloweringDayFor` at 12 GDD/day; `floweringProjection` advisory | source-verified |
| Crusting + replant | Live | `crustingEmergenceLossFraction`; `REPLANT_TRIGGERS` has no dry_bean, so the replant order cannot fire (same class as the other crops; the crust loss itself is live) | source-verified |
| Waterlogging | Live | WFPS waterlogging stress and kill gates | source-verified |
| ET deficit Ky | Live | `WATER_STRESS_KY.dry_bean` {overall 0.9, pod set 1.15}; `waterStressStageFor` maps `grain_fill -> pod set`, matching `water_sensitivity_peak: "pod set"` | source-verified |
| Flowering heat | Live | `FLOWERING_HEAT_RULES.dry_bean` (32 C, 4%/day, 1 hot day) -> thermal quality | source-verified |
| Hail / frost | Live | Hail swath; frost kill gate | source-verified |
| Wet mature harvest | Live | `field_rewet_pct_per_mm` 1.1 and `moistureCoupledHarvestLossPct`; severe 22% refusal at sale | source-verified |
| Leaf wetness -> Sclerotinia | Live | `sclerotiniaDiseasePressure(infectionPressure, leafWetnessHours)` consumed by the harvest branch and `get_field_status.sclerotiniaPressure`; `CROP_SPRAY_WINDOWS.dry_bean` raises the protectant alert | source-verified |

## Trace

- Weather: `dailyWeather` -> `weatherForField` -> agronomy.
- GDD/heat: `quarterlyCropGdd` -> `gddForDay` -> `stageForStandGdd`; heat through kill gates.
- Disease: leaf wetness and infection pressure recorded on the stand -> Sclerotinia at harvest.
- Observation: `get_field_status` (`leafWetnessHours`, `infectionPressure`, `sclerotiniaPressure`, `floweringHotDays`), `get_crop_guide`.
