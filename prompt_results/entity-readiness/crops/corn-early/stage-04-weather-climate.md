# Stage 4 - Weather and climate

## Verdict

**Partially functional.** GDD (Celsius, 1.8 scale for Fahrenheit degree-days), heat, frost, hail, water Ky, disease and flowering-date publication are live. Green snap is dead (CE-01) and the crusting helper is a dead duplicate (CE-02). The frost-flexibility thesis is mechanically supported by the lower 1,250 GDD target but is a weather outcome, not a source-verifiable guarantee.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| GDD | 10/30 C basis, 1,250 C-days; Fahrenheit degree-days convert by 1.8 with no 32 offset | catalog, `src/farmbench/engine/phenology.ts#gddForDay`, `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` | source-verified |
| Soil-temp gate | 10 C | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#calibratedPlantingSoilTempGate` | source-verified |
| Flowering date | Published at stand creation and per day | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` | source-verified |
| Water stress | Aliased corn Ky (0.4 V6-V12, 1.5 VT-R1, 0.8 R2-R5, overall 1.3) over ET deficit reaches yield; diagnostics published | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | source-verified |
| Flowering heat | Crop-specific heat rule at VT/R1 | `src/farmbench/engine/crop-kill-gates.ts` (`floweringHeatYieldFactor`), `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` | source-verified |
| Frost | Graded frost kill from temperature vs hardiness | `src/farmbench/engine/crop-kill-gates.ts#frostKillFactor` | source-verified |
| Hail | Per-field hail damage factor | `src/farmbench/engine/agronomy.ts#hailDamageFactor` | source-verified |
| Disease | Disease severity reaches harvest yield; the 55% variety rating raises the effective pest weight versus a 60% corn variety | `src/farmbench/engine/crop-completion-harvest.ts` (`diseaseSeverityYieldFactor`), `src/farmbench/engine/crop-completion.ts` (`pestWeight`) | source-verified |
| **Green snap** | `greenSnapFactor` exported, zero callers | `src/farmbench/engine/timing-curves.ts#greenSnapFactor` | source-verified (CE-01) |
| **Crusting duplicate** | `crustingStandFactor` exported, zero callers; live path is `crustingEmergenceLossFraction` | `src/farmbench/engine/timing-curves.ts#crustingStandFactor` | source-verified (CE-02) |
| Frost escape observable | Field status publishes stage, predicted flowering and forecast; the 1,250 GDD target makes maturity earlier than corn's 1,425 | `get_field_status` | source-verified |

## Trace

The hybrid's reason to exist is the shorter season: a 1,250 C-day target reaches flowering and maturity earlier than full-season corn, so on a frost-prone field it can finish before a killing frost. The mechanics are present and observable (stand GDD target is clamped from the variety; predicted flowering is published), but whether the frost escape materializes is a weather outcome. The disease trait is not cosmetic: the lower resistance raises the effective disease weight at harvest. The two dead helpers are the same shared timing-curve exports found in the corn audit.

## Findings

- **CE-01 (Medium)** - `greenSnapFactor` is dead; green snap cannot occur.
- **CE-02 (Low)** - `crustingStandFactor` is a dead duplicate of the live crusting authority.
