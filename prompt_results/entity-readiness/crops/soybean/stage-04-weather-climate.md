# Stage 4: Weather and climate: good and bad — soybean

**Stage verdict: Fully functional.** 1200-GDD Celsius basis, calibrated Ky, heat/frost/hail/disease and the late-autumn EMC path are live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| GDD + Ky | `src/farmbench/catalog/data/crops/soybean.json:4-10 / yield.ts#WATER_STRESS_KY:192` | source-verified | soybean {overall:0.85, R1_R2:0.5, R3_R5:1.1} |
| Drydown/EMC | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30 / calibrated-weather.ts#soybeanEmcMoisturePct` | source-verified | wet cool autumn drives EMC and sprout/mycotoxin concerns |
| Pollination effect | `src/farmbench/engine/crop-quality.ts / agronomy.ts` | source-verified | light pollination dependence changes set rather than only emitting a notice |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.

## Findings at this stage

CR-03: advisory-only `waterStressFactor` is not the live multiplier (ET/Ky is).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
