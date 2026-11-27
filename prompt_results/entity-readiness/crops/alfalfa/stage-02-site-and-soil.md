# Stage 2 — Site and soil: best and worst ground

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable (partial) · Settled ✓ · Repeatable ✓ → **Fully functional** for the live decision path; **Partially functional** for agent-facing best/worst-ground disclosure.

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** from current `src/`; design intent from `lat.md/land-water.md`, `lat.md/crops.md#Soil` (**committed-artifact**). Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Texture-based field capacity, wilting point, infiltration, conductivity; pH/compaction/water growth limits; trafficability gate | `engine/soil.ts#createSoil`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason` (see `lat.md/crops.md:11`) | source-verified | Exposed / Effective |
| Soil class multiplier, compaction and stone read into planting/settlement quality | `engine/crop-completion.ts:555-603` (`soilClassMultiplier`, `compactionUplift`), `:915-919` (`stoneBruiseDockagePct` for `STONE_SENSITIVE_CROPS`); `engine/agronomy.ts:1301-1303` (`phQualityFactor`) | source-verified | Effective |
| Trafficability blocks field work and `trafficOverride` prices forced work | `tools/registry-work-order-harvest.ts:72-74,319-322`; `engine/scheduler/work-orders.ts#WorkOrderEffectData.trafficOverride` (`lat.md/scheduler.md:11`) | source-verified | Reachable |
| Rotation interval 3 for alfalfa, preceding alfalfa +2% to the next crop, live pathogen pressure | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525-541` (`alfalfa:3`), `#refinedRotationQualityFactor:330-362` (`last === 'alfalfa' → ×1.02` at `:354`, pathogen at `:359`), `#rotationPathogenPressure:567-589` | source-verified | Effective |
| Agent sees soil texture/FC/WP/WFPS, trafficability reason, stone load, lime status, drainage and microclimate before committing | `engine/observe-views.ts#projectFieldBlocks:1272-1360`, microclimate `:1429-1464`, runoff `:1329-1341` | source-verified | Observable |
| Perennial history written on every cut so rotation memory accrues across the stand | `engine/crop-completion.ts#withFieldHistory:1263-1282`, `:1285-1302`; `engine/field-history.ts#withFieldHistory:17` | source-verified | Settled |

## Full trace

- **Public tool/action + schema.** `get_field_status` (`observe`, `*`, `field_ids`, `include_zones`), `get_soil_report`/`get_drainage_risk` in `tools/registry/observability.ts`; `plant_field` (`field_work`, M/A, `fieldId`, `cropId`, `acres`, `seedRate`, aliases normalized via `tools/registry.ts#TOOL_ARG_ALIASES`).
- **Registration/availability predicate.** `TOOL_REGISTRY:380` uniqueness at `:432`; `availableToolsForState:498`; `get_field_status` has no state predicate, so soil is readable in the opening state.
- **Handler.** `getFieldStatus.invoke` (`observability.ts:191`) → `projectFieldBlocks` (`observe-views.ts:1272`); `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts`) runs rotation checks at `:135-167`.
- **Engine mutation.** Planting writes soil-derived `yieldPotentialPerAcre` and stand; `applyFieldOperationCompletion`/`agronomy.ts` write soil state; harvest writes `settleCropNutrientsAtHarvest` soil and field history.
- **Scheduler/Night caller.** `engine/scheduler/index.ts#runScheduler` binds machine/operator; `engine/agronomy.ts#createAgronomySystem` advances soil nightly; `runTick` order `scheduler → agronomy → ...` (`engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43`).
- **Persisted state and invariants.** `FieldState.soil`, `soilClass`, `stoneLoad`, `compaction`, `lime`, `fieldHistory`; `assertStateInvariants` at `tick.ts:103`.
- **Observation/alert.** `trafficabilityReason`, `limeStatus`, `tileConditionPct`, `pondDepthMm`, `frostPocketOffsetC`, `hailRiskMultiplier` in `FieldObservation` (`observe-views.ts:1324-1360,1429-1464`); `observe-alerts.ts` emits enabling tools (`get_drainage_risk`, `get_nutrient_status`).
- **Ledger/NAV settlement.** Soil quality reaches `settledValueFactor` and growing/perennial NAV (`engine/scoring.ts#cropValueCents:943`); lime/fertilizer costs post through `crop-operations.ts#applyLime:304` and `#applyFertilizer:146`.
- **Source symbols.** `engine/soil.ts#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`; `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525`, `#refinedRotationQualityFactor:330`, `#rotationPathogenPressure:567`; `engine/crop-completion.ts:555,915,1263`; `engine/observe-views.ts:1272`.

## Defects

No alfalfa-specific defect in the live soil/rotation path. Advisory limitation: the generic `get_crop_guide` does not state alfalfa's pH sensitivity or the best/worst ground profile (folded into ALF-07).
