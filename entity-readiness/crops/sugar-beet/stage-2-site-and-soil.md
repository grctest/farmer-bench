# Stage 2 — Site and soil: best and worst ground

**Stage verdict: Partially functional.** Soil physics, class ceilings, pH, trafficability,
stone load, compaction and a 3-year rotationwith pathogen pressure are all live; the
next-season plow is only a priced warning, and the soil-quality readout does not
translate into a sugar-beet-specific suitability signal.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Texture → field capacity / wilting point / trafficability | `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#isTrafficable`, `#soilTrafficabilityReason` | source-verified | Reachable, Observable |
| Soil-class yield ceiling | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `#SOIL_CLASS_YIELD_MULT`, `#compactionUplift` | source-verified | Effective |
| pH sufficiency | `src/farmbench/engine/soil.ts#phQualityFactor` (called from quality path) | source-verified | Effective |
| Stone penalty for roots | `src/farmbench/engine/soil-grading.ts#stoneDamageProbability`; warnings `src/farmbench/tools/registry-work-order-planting.ts:143-148` | source-verified | Effective |
| Rotation interval 3 for sugar beet | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525-541` (`sugar_beet: 3`) | source-verified | Reachable |
| Pathogen pressure reaches quality | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure:567` called at `:359` | source-verified | Effective |
| Plow flag set at harvest | `src/farmbench/engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS:149-152`, set at `:1258-1295` | source-verified | Effective |
| Plow enforced next season | warning `registry-work-order-planting.ts:140-142`; penalty `crop-completion.ts:576` (`0.85`) — **not a hard gate** | source-verified | Effective (fails mandatory) |
| Soil shown before commitment | `observability.ts#getFieldStatus:250-340` (texture, ph, stoneLoad, compaction, trafficabilityReason) | source-verified | Observable |

## Full trace

- **Public tool / action + schema**: `get_field_status` (`observe`, `*`, `field_ids[]`, `include_zones`) `observability.ts:182`; `plant_field` / `create planting work order` (`field_work`, `M/A`, args `cropId|fieldId|acres|varietyId|seedLotId|finalPlantingOverride`) `src/farmbench/tools/registry-work-order-planting.ts`; `till_field` via `src/farmbench/tools/registry/field-work.ts`. Fields `plowRequiredNext` surfaced at `observability.ts:325`.
- **Registration / availability predicate**: `TOOL_REGISTRY` (`registry.ts:380`) built from ordered domain entries; `availableToolsForState` (`registry.ts:498`) gates by phase and `hasDomain`. No duplicate registration found.
- **Handler**: `createPlantingWorkOrder` reads field soil, computes rotation inoculum (`registry-work-order-planting.ts:127-133`), pushes `rotation_interval_short`, `plow_required`, `stone_load` warnings (`:134-148`).
- **Engine mutation**: `applyCropWorkOrderCompletion` (`crop-completion.ts`) writes `soilClassMultiplier` (`:489`), `plowPenaltyFactor` (`:576`), and at harvest `plowRequiredNext: true` (`:1293-1295`); `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1145-1158`) clears the flag after a till pass.
- **Scheduler / Night caller**: `runScheduler` (`src/farmbench/engine/scheduler/index.ts#runScheduler`) binds machine/operator; Night soil flux in `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- **Persisted state + invariants**: `FieldState.plowRequiredNext` etc. at `src/farmbench/engine/state/field-state.ts:140-142`; validated in `src/farmbench/engine/state/invariants-foundation.ts:63-67`; rotation history via `withFieldHistory` (`crop-completion.ts:1263-1287`).
- **Observation / alert**: `get_field_status` rows; rotation/plow warnings converted to notices with enabling tools; `observe.ts#buildObservation` publishes alerts.
- **Ledger / NAV settlement**: soil N/P/K/compaction/stone signed NAV adjustments in `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (per `lat.md/scoring.md`).
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | Stone/stone-free suitability is readable and plantable. |
| Executed | Pass | Warnings + class multiplier applied on completion (SV). |
| Effective | **Partial** | Class/pH/stone/pathogen all reach yield/quality; plow is a 15% penalty, not a requirement (SB-04). |
| Observable/recoverable | Pass (with caveat) | Soil fields shown; no sugar-beet-specific suitability verdict. |
| Settled/durable | Pass | Rotation history and plow flag persist across ticks/year boundary. |
| Repeatable/economical | Pass | 3-year rotation enforced; second-season path exists. |

Findings: **SB-04** (plow not mandatory), **SB-01** (no crop-specific suitability/grade preview).
