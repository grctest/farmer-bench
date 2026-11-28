# Stage 2: Site and soil: best and worst ground — corn early hybrid

**Stage verdict: Fully functional.** Same soil and trafficability gates as corn; frost-pocket visibility supports the frost-escape thesis.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Soil factors | `src/farmbench/engine/soil.ts#phQualityFactor/isTrafficable / yield.ts#continuousCornYieldFactor:326` | source-verified | soil multipliers, pH, compaction and stone penalties live |
| Rotation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure:1358 / timing-curves.ts#MULCH_BONUS_CROPS:1074` | source-verified | rotation interval 1; preceding corn penalised; early hybrid is in the mulch set |
| Frost visibility | `src/farmbench/tools/registry/observability.ts:884-928` | source-verified | elevation/frost-pocket data published in field status |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- A preceding soybean/alfalfa/cover crop returns the legume N credit and rotation quality bonus (`crop-completion.ts`, `crop-quality.ts`).

## Findings at this stage

CR-01 applies (storage flag); no separate site defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
