# Stage 2 — Site and soil: best and worst ground

**Verdict: Fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Soil class yield multipliers, pH, trafficability, compaction, stones, per-field rain/hail read by crop decision path | `engine/soil.ts#waterStress`, `#nutrientSufficiency`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`, `#updateSoilWithFlux`; `engine/soil-grading.ts#soilGradingQualityFactor`, `#limeStaleStatus` | source-verified |
| Winter wheat stubble/mulch residue credit reaches state | `engine/timing-curves.ts#MULCH_BONUS_CROPS:1141-1150` (includes `winter_wheat`); `engine/crop-completion.ts:999` consumes at harvest | source-verified |
| Preceding wheat/small grain raises pathogen pressure | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1652-1677` maps `winter_wheat → 'sorghum_small_grain'`; `#rotationPathogenPressure` | source-verified |
| Favourable rotation returns quality bonus | `engine/crop-quality.ts#refinedRotationQualityFactor` (clamped 0.72–1.05) | source-verified |
| Stubble flag changes residue handling at harvest | `winter_wheat.json#flags` includes `stubble_crop`; `engine/crop-completion-harvest.ts:1620-1645` `STUBBLE_RESIDUE_FRACTION` | source-verified |
| Frost-heave / winterkill exposure visible in `get_field_status` | `engine/crop-kill-gates.ts#evaluateCropKillGates:200` (`winterWheat` branch); `engine/observe-views.ts` frost exposure; `tools/registry/observability.ts:1036-1091` | source-verified |
| Field trafficability / soil temperature gate shown before committing | `lat.md/crops.md#Soil`; `engine/soil.ts#isTrafficable`; `tools/registry/field-work.ts#fieldWorkToolEntries` (plant/field verbs) | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_field_status`, `get_soil_report`, `get_crop_guide` (observe domain, phase `*`, read-only); `plant_field` / `till_field` / `spray_field` (field_work domain, orders 11–24.9, admit `fieldId`/`zoneId`/`zones[]` per `lat.md/crop-operations.md#Harvest losses and field history`).
- **Registration / availability:** `tools/registry/observability.ts#observabilityToolEntries`; `tools/registry/field-work.ts#fieldWorkToolEntries`; filtered by `tools/registry.ts#availableToolsForState`.
- **Handler:** field-work handlers build work orders via `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; no-till `till` order refused via `tillageConflictReason` (`tools/registry-work-orders.ts:974`, `engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`).
- **Engine mutation:** `engine/crop-operations.ts#applyFieldOperationCompletion` applies residue retention on till passes; `engine/soil.ts#applyNutrients/#applyLime/#updateSoilWithFlux` mutate soil truth; harvest residue/credits settle at `engine/crop-completion-harvest.ts#applyHarvestCompletion`.
- **Scheduler / Night caller:** `engine/agronomy.ts#createAgronomySystem` per-tick field pass (fixed scan param 10 via `engine/systems.ts#createStandardSystems`), `engine/spatial/grid-tick.ts#gridTickEnabled` on zoned fields.
- **Persisted state / invariants:** soil texture/water/nutrient/pH/compaction on `FieldState`; residue, last-tillage-year and rotation history persisted; `engine/state/invariants.ts#assertStateInvariants` checks bounds (called from `engine/tick.ts:117`, run-store, dispatcher).
- **Observation / alert:** `get_field_status` publishes soil/trafficability/frost/mulch carry (`engine/timing-curves.ts#mulchCarryStateForField` advisory view), blight pressure; spring/frost and crust alerts via `engine/observe-alerts.ts#fieldDecisionProjection`.
- **Ledger / NAV settlement:** field operations post fuel/labour/chemicals through `engine/crop-operations.ts#applyFertilizerWorkOrder/#applyLimeWorkOrder/#applySprayWorkOrder`; soil/lime assets carry into NAV via scoring.
- **Exact symbols:** as in matrix. Evidence class all `source-verified`.

## Findings

None specific to this stage. The mulch fix (prior audit) is verified live: `MULCH_BONUS_CROPS` in `timing-curves.ts` and consumed at harvest (`crop-completion.ts:999`).

## Resolved since prior audit

- Prior "mulch/no-till residue credit not reaching state" resolved (`timing-curves.ts#MULCH_BONUS_CROPS` + `crop-completion.ts#applyHarvestCompletion`).
