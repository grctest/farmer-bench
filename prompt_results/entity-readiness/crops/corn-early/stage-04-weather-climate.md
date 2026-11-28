# Stage 4: Weather and climate: good and bad — corn early hybrid

**Stage verdict: Fully functional.** Celsius GDD, aliased Ky, heat/frost/hail/disease all live; the 55% disease rating is real.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| GDD basis | `src/farmbench/catalog/data/crops/corn_early.json:4-10 / phenology.ts#gddForDay` | source-verified | 10/30 C, 1,250 C-days; F input scaled ×1.8 |
| Aliased Ky | `src/farmbench/engine/yield.ts#WATER_STRESS_KY:191 / #waterStressCropIdFor:219` | source-verified | corn curve {1.3, 0.4 V6-V12, 1.5 VT-R1, 0.8 R2-R5} applied to early corn |
| Disease trait | `src/farmbench/engine/varieties.ts:48 / yield.ts#diseaseSeverityYieldFactor:438` | source-verified | 0.55 disease resistance feeds higher disease loss than full-season corn |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- The shorter 1,250-GDD season genuinely escapes late frost that would damage 1,425-GDD corn, and the earlier window is published.

## Findings at this stage

CE-04: the maturity advantage is published as GDD/RM deltas, not an -8-day field.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
