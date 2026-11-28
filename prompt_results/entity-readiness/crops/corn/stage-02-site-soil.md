# Stage 2: Site and soil: best and worst ground — corn (field)

**Stage verdict: Fully functional.** Soil, pH, trafficability, compaction, frost-pocket and rotation effects reach the crop decision path.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Soil factors | `src/farmbench/engine/soil.ts#phQualityFactor/isTrafficable/soilTrafficabilityReason / yield.ts#continuousCornYieldFactor:326` | source-verified | soil class multipliers, pH, compaction and stone penalties are live |
| Rotation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure:1358 / refinedRotationQualityFactor` | source-verified | preceding corn penalised 5/10/15% via `CONTINUOUS_CORN_YIELD_PENALTY_PCT:320-323`; legume credit from `crop-zones.ts#legumeNCreditForCrop` |
| Observation | `src/farmbench/tools/registry/observability.ts:884-928,1528-1561` | source-verified | `get_field_status` publishes trafficability and next enabling tool |

## Complete end-to-end trace

- Growth: `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1018`, `effectiveGddForDay:988`, `dailyQualityProduct` and `predictedFloweringDayFor:23`; stress reaches biological yield via `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190`/`etDeficitYieldFactor`, `continuousCornYieldFactor:326`, `hailDamageFactor:416`, `diseaseSeverityYieldFactor:438` and `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:656`/`greenSnapFactor:260`/`frostKillFactor:242`.
- Neighbour/apiary concerns are published by `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` and `crop-quality.ts#beeHazardYieldFactor:1709`.
- Observation: `get_crop_guide`/`get_field_status` from `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:884-928`, `:1528-1561`, `:1687-1707`) publish window, stage, stress, vernalization (winter wheat) and `harvestHorizon`/`requiresMultiYear` with enabling tool; `buildObservation` (`src/farmbench/engine/observe.ts`) carries alerts and opportunities.

## Findings at this stage

CR-03 (Low): the legacy `waterStressFactor` is advisory with no production caller; live stress is the ET/Ky path.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
