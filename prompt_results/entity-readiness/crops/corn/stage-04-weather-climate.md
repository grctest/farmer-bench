# Stage 4: Weather and climate: good and bad — corn (field)

**Stage verdict: Fully functional.** Celsius GDD, crusting/replant, water stress, flowering heat, green snap, hail and disease are calibrated and consumed.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| GDD basis | `src/farmbench/catalog/data/crops/corn.json:4-10 / phenology.ts#gddForDay` | source-verified | 10/30 °C, 1,425 C-days; Fahrenheit scaled ×1.8 (core-primitives units) |
| Weather losses | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction:452/#replantTriggered:568/#floweringHeatYieldFactor:656/#greenSnapFactor:260` | source-verified | post-plant crusting triggers replant; heat at VT is stage-gated |
| Water stress | `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190` | source-verified | corn {overall:1.3, V6_V12:0.4, VT_R1:1.5, R2_R5:0.8} |
| Spray gates | `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy / observe.ts` | source-verified | humidity/leaf-wetness reach spray efficacy and disease alerts |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- `predictedFloweringDayFor` is published in field status so heat and spray windows can be planned.

## Findings at this stage

CR-03: `waterStressFactor`/`lodgingLossFactor` are advisory-only helpers with no production caller.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
