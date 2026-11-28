# Stage 7: Growth and monitoring — winter wheat

**Stage verdict: Fully functional.** Stages advance across the year boundary and vernalization progress is published.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Stage advance | `src/farmbench/engine/phenology.ts#createCropStand/#effectiveGddForDay:988 / agronomy.ts#chillingHoursSincePlanting` | source-verified | dormant/vernalizing stage integrated with chilling hours |
| Observation | `src/farmbench/tools/registry/observability.ts:896-934` | source-verified | population, stage, vernalization progress/satisfaction, predicted flowering, stress, next tool |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- A missing vernalization observation would be a real finding; it is present and actionable.

## Findings at this stage

WW-03 limits the semantics of the gate, not its observability.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
