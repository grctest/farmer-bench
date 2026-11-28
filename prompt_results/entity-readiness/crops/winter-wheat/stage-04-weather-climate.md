# Stage 4: Weather and climate: good and bad — winter wheat

**Stage verdict: Partially functional.** Celsius GDD and calibrated Ky are live, but vernalization scales GDD rather than gating flowering absolutely.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| GDD + vernalization | `src/farmbench/catalog/data/crops/winter_wheat.json:4-10 / phenology.ts#effectiveGddForDay:988-1015` | source-verified | 0/25 C, 1650 C-days; `thermalGdd * vernalized * dayFactor` |
| Ky + spray | `src/farmbench/engine/yield.ts#WATER_STRESS_KY:193 / crop-interventions.ts#diseaseWindowSprayValue` | source-verified | small_grain {1.0, boot_anthesis 1.3}; `fusariumTimingAdjustment` at Feekes 10.5.1 is live |
| Observation | `src/farmbench/tools/registry/observability.ts:896-934` | source-verified | `vernalizationProgress`/`vernalizationSatisfied` published with diagnosis |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- A warm-autumn stand with partial chilling still accrues scaled GDD; `vernalizationSatisfied` is reported but is not an absolute stage-transition precondition.

## Findings at this stage

WW-03: vernalization is a GDD scaler, not a hard flowering gate.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
