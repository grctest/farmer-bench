# Stage 2: Site and soil: best and worst ground — winter wheat

**Stage verdict: Fully functional.** Soil factors, mulch credit, rotation memory and winterkill exposure are live and visible.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Soil factors | `src/farmbench/engine/soil.ts#phQualityFactor/isTrafficable/#soilTrafficabilityReason` | source-verified | soil multipliers, pH, compaction, stone penalties live |
| Rotation/mulch | `src/farmbench/engine/timing-curves.ts:1067 / crop-quality.ts#rotationPathogenPressure:1358` | source-verified | winter_wheat in `MULCH_BONUS_CROPS`; preceding wheat/small grain raises pathogen pressure |
| Winterkill | `src/farmbench/tools/registry/observability.ts:884-928` | source-verified | frost-heave/winterkill exposure visible in field status |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- Stubble flag changes residue handling at harvest (`crop-completion.ts#applyFieldOperationCompletion`).

## Findings at this stage

No separate defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
