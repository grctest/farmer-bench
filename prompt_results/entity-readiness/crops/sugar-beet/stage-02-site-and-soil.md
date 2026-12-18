# Stage 2 — Site and soil: best and worst ground

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Texture → field capacity, wilting point, infiltration, conductivity | `engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour` | source-verified |
| Water/nutrient/pH limits and trafficability gate | `engine/soil.ts#waterStress`, `#nutrientSufficiency`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason` | source-verified |
| Compaction state and stone penalty reach yield/quality | `engine/soil.ts#updateSoilWithFlux` + `engine/yield.ts#yieldPotential` soil-class multiplier; `engine/harvest.ts#rockIngestionOutcome`; `engine/crop-quality.ts#harvestQualityOverlay` `stoneStatePct` (#899-919) | source-verified |
| Soil/pH/trafficability/stone shown before commitment | `tools/registry/observability.ts#get_field_status` field soil/trafficability readout; `tools/registry/field-work.ts#fieldWorkToolEntries` planting accepts a target population only inside the catalog band | source-verified |
| Rotation interval 3 for sugar beet | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (#1680-1696) `sugar_beet: 3`; `#refinedRotationQualityFactor` (#643-678) root-crop repeat ×0.96; `#rotationPathogenPressure` (#1722-1749) | source-verified |
| Mandatory next-season plow rather than silently optional | `engine/field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS` (#783-829) flags sugar-beet; `engine/crop-completion.ts#1021` applies 0.85 stand-health penalty; `engine/crop-operations.ts#2000-2013` clears on a `till` order; `engine/scheduler/carry-over.ts#plowObligationResumeDecision` (#70) holds a follower plant | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `get_field_status` (`observability.ts#498`) and the five whole-field verbs `plant_field`, `spray_field`, `harvest_field`, `fertilise_field`, `irrigate_field` (`tools/registry/field-work.ts#291/370/646/589/470`), plus `set_tillage_system` (#1693) and `manage_storage`/till actions. Schemas are registry-generated/closed via `registry.ts#844-905`. |
| Registration / availability | `TOOL_REGISTRY` unique names (#908-917), `isAgentAdmitted` (#962), phase index `toolsForPhase` (#1037), state predicate `availableToolsForState` (#1054); a `till` order on a no-till field is refused by `applyFieldOperationCompletion`. |
| Handler → mutation | `plant_field`/`fertilise_field` create work orders; `engine/crop-completion.ts#applyPlantCompletion` and `engine/crop-operations.ts#applyFieldOperationCompletion` settle soil/field state; pH drift delegates to `engine/soil.ts#acidificationPhDelta`; `applyLime`/`applyNutrients` move pools. |
| Scheduler / Night caller | `engine/agronomy.ts#createAgronomySystem` walks fields each tick; `engine/tick.ts#runTick` and the scheduler bind machine/operator capacity. Compaction/weed seedbank/carryover accrue per tick/Night. |
| Persisted state / invariant | `FieldState` soil pools/texture/pH/compaction/`plowRequiredNext` (`state/field-state.ts#180`); `assertStateInvariants` (`state/invariants.ts#127`) and foundation checks validate boolean `plowRequiredNext` (#62-63). |
| Observation / alert | `get_field_status` reports pH sufficiency, trafficability and its reason, stone state, weed/carryover alerts; `observe-alerts.ts#1192` raises a plow-required alert; `observe-views.ts#fieldDecisionProjection` uses the same latest-test availability as harvest settlement. |
| Ledger / NAV | Till/fertilizer/lime work posts fuel/wear/input debits through `crop-operations.ts`; harvest-side stone damage posts `ROCK_INGESTION_DAMAGE_CENTS` and downtime; NAV credits soil/field assets in `scoring.ts`. |
| Evidence class | source-verified throughout. |

## Good vs bad ground (as simulated)

- Good: deep, stone-free, well-drained, trafficable soil; pH inside the sufficiency band;
  prepared seedbed (`crop-interventions.ts#plantingSeedbedFactor`, 8% same-year bonus);
  a legume predecessor gives the +2% quality credit (`crop-quality.ts#667-672`).
- Bad: waterlogged/crusted seedbed (`isTrafficable` blocks work; GDD only accrues while
  trafficable — `lat.md/crops.md`), stony ground raises tare/bruise
  (`harvestQualityOverlay#stoneStatePct`), pH outside sufficiency drags
  `phQualityFactor`, and a tight (<3-year) rotation or a repeated root crop compounds
  pathogen pressure through `refinedRotationQualityFactor`.
- The plow obligation is a real duty: skipping it costs 0.85 stand health next season and
  pauses a follower plant until a `till` order clears the marker.
