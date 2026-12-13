# Stage 4 - Weather and climate

## Verdict

**Partially functional.** GDD, heat, frost, hail, moisture, lodging, disease and pollination weather are live and consequential. One Medium defect: `greenSnapFactor` is exported but never called, so the V8-V12 wind green-snap risk is not applied (CG-01). `crustingStandFactor` is also uncalled, but its live replacement exists (CG-02).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| GDD | Corn GDD base 10 / upper 30; canonical unit is Celsius C-days; Fahrenheit degree-days convert by a 1.8 scale factor with no 32 offset | `src/farmbench/engine/phenology.ts#gddForDay`, `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` | source-verified |
| Soil-temp gate | Planting requires the calibrated 10 C soil gate | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate`, `#PLANTING_SLOPES` (corn `minSoilTempC: 10`) | source-verified |
| Crusting | Rain within 48 h of planting on crust-prone soils lowers emergence and can trigger replant; the live path is `crustingEmergenceLossFraction` | `src/farmbench/engine/crop-zones.ts` (line 1884), `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics` | source-verified |
| **Green snap** | `greenSnapFactor(windKmh, vegetative)` is exported and has zero callers in `src/farmbench`; no wind-snap loss reaches the stand | `src/farmbench/engine/timing-curves.ts#greenSnapFactor` | source-verified (CG-01) |
| **Crusting duplicate** | `crustingStandFactor(rain, daysToEmergence)` is exported and uncalled; it wraps the same `crustingEmergenceLossFraction` live elsewhere | `src/farmbench/engine/timing-curves.ts#crustingStandFactor` | source-verified (CG-02) |
| Water stress | Stage Ky (V6-V12 0.4, VT-R1 1.5, R2-R5 0.8, overall 1.3) over ET deficit reaches yield; diagnostics are published | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | source-verified |
| Flowering heat | Sustained heat at VT/R1 reduces yield with a crop-specific rule | `src/farmbench/engine/crop-kill-gates.ts` (`floweringHeatYieldFactor`), `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` | source-verified |
| Hail/frost | Hail reduces yield per field intensity; frost kill is a graded function of temperature vs hardiness | `src/farmbench/engine/agronomy.ts` (`hailDamageFactor` at 1758), `src/farmbench/engine/crop-kill-gates.ts#frostKillFactor` | source-verified |
| Lodging | Wind + rain + excess N at grain fill raise lodging, which lowers yield | `src/farmbench/engine/yield.ts#lodgingPercentFromWeather`, `#lodgingStressFactor` | source-verified |
| Disease | Disease severity maps to yield at harvest | `src/farmbench/engine/crop-completion-harvest.ts` (`diseaseSeverityYieldFactor` at 1024) | source-verified |
| Flowering date | `predictedFloweringDayFor` publishes a date in stand creation and phenology records | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` | source-verified |
| Smoke/leaf wetness | Smoke index reaches work restrictions and apiary taint; humidity enters storage/forage; leaf-wetness hours feed disease pressure | `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/bees-winter-storage.ts`, `src/farmbench/engine/crop-quality.ts` | source-verified |

## Trace

Corn weather risk is stacked from germination to grain fill: a cold seedbed loses stand, a crusted surface blocks emergence, a dry summer loses biomass through stage-specific Ky (worst at flowering), heat at anthesis cuts pollination, wind/hail/frost do physical damage, and wet autumns raise disease and storage risk. The only named mechanism with no live caller is green snap: the helper models the brittle V8-V12 window but nothing invokes it, so only lodging (grain fill) covers wind damage.

## Findings

- **CG-01 (Medium)** - `greenSnapFactor` is dead; green snap cannot occur.
- **CG-02 (Low)** - `crustingStandFactor` is a dead duplicate of the live crusting authority.
