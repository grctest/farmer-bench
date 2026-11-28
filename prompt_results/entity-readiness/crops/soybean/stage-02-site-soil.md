# Stage 2: Site and soil: best and worst ground — soybean

**Stage verdict: Fully functional.** Soil gates are live and the legume rotation credit and +2% quality bonus reach the next crop.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Soil factors | `src/farmbench/engine/soil.ts#phQualityFactor/isTrafficable / field-history.ts#rotationPenaltyForFieldZone` | source-verified | soil multipliers, pH, compaction, stone and per-field rain variation live |
| Legume credit | `src/farmbench/engine/crop-completion.ts:1679-1692 / crop-zones.ts#legumeNCreditForCrop` | source-verified | 40 lb/ac credit banked once per crop-year; `nitrogen_credit_lb_ac:40` in catalog |
| Quality bonus | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor / rotationPathogenPressure:1358` | source-verified | +2% legume-predecessor credit consumed by grade; consecutive soybean raises pathogen pressure |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- The light pollination dependence is published at flowering (`observability.ts:884-928`); apiary/spray adjacency uses `beeHazardYieldFactor`.

## Findings at this stage

No defect; the +2% bonus and 40 lb credit are consumed by real code.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
