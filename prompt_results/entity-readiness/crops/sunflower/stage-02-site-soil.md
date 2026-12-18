# Stage 2 — Site and soil: best and worst ground (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Soil texture drives field capacity / wilting point / infiltration / conductivity; water, pH, compaction truth | `soil.ts#createSoil`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `infiltrationCapacityMm`, `hydraulicConductivityMmPerHour` | source-verified |
| Soil class yield multiplier consumed in realised ceiling | `soil-grading.ts#soilClassYieldMultiplier:83`; `crop-completion.ts:834,1055` | source-verified |
| pH sufficiency factor and trafficability gate with reason | `soil.ts#phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason` | source-verified |
| Stone penalty / residue dockage on lot | `crop-completion.ts:1243` (`ceilingMult`), harvest `stoneDockage` in `crop-completion-harvest.ts:1427` | source-verified |
| Per-field rain/hail/frost microclimate read before commit | `agronomy.ts#settleFieldWeatherAndSoil` (localWeather, hail swath, frostKillMin); `lat.md/crops.md#Soil` | source-verified |
| Mulch/no-till residue credit reaches state; sunflower included | `timing-curves.ts#MULCH_BONUS_CROPS:1141-1150` (sunflower `:1146`); `crop-operations.ts#applyFieldOperationCompletion`; `crop-completion.ts#establishmentBonusPct` | source-verified |
| Rotation interval 2 for sunflower enforced as a penalty (free-will planting) | `crop-quality.ts#ROTATION_INTERVAL_YEARS:1685`; `field-history.ts#rotationAcceptance` | source-verified |
| Shared Sclerotinia with dry_bean raises `rotationPathogenPressure` | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1664-1669`, `#rotationPathogenPressure:1722`, `#refinedRotationQualityFactor:675` | source-verified |
| Favourable rotation grants quality credit | `crop-quality.ts#refinedRotationQualityFactor` (legume-predecessor +2%, clamp 0.72–1.05) | source-verified |
| Stubble flag changes residue handling at harvest | `sunflower.json#flags` `stubble_crop`; `crop-completion.ts#RESIDUE_FACTOR_BY_CROP` sunflower `0.5` (`:189`); `STUBBLE_RESIDUE_FRACTION` | source-verified |
| Hive option shown to agent at flowering | `observability.ts:804-818` (`manage_bees` enabling tool); `apiary-contracts.ts` | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_field_status` (soil class, pH, trafficability reason,
  mulch/establishment status, rotation advisory), `get_crop_guide` (flags, stubble),
  `get_rotation_status`/`fieldDecisionProjection` (rotation), `manage_bees` / apiary contract
  tools (hive option), `set_tillage_system` (no-till policy), `record_crop_plan`.
- **Registration / availability:** all registered in `TOOL_REGISTRY`; agent-visible via
  `providerVisibleTools`; `availableToolsForState` gates by phase/domain. Read tools are
  observability-phase visible; the hive option only appears while a sunflower stand is
  `flowering` (`observability.ts:767-773`).
- **Handler / engine mutation:** `applyFieldOperationCompletion` applies residue retention and
  a `till` order on a no-till field is refused (`lat.md/crops.md#Tillage strategy`);
  `establishmentBonusPct` credits a prepared seedbed/mulch-before-till; `applyPlantCompletion`
  applies `soilClassMultiplier` and `refinedRotationQualityFactor` to the yield ceiling.
- **Scheduler / Night caller:** `createAgronomySystem` per-tick field scan
  (`systems.ts#createStandardSystems` fixed scan 10); Night health/pest pressure folds into
  `dailyQualityProduct`.
- **Persisted state / invariants:** soil pools, pH/compaction, `establishmentBonusPct`, field
  history (4-season bound) and zone histories persist; `assertStateInvariants` checks soil/field
  bounds.
- **Observation / alert:** `fieldDecisionProjection`, `soilTrafficabilityReason`, Sclerotinia
  head-rot alert (`observe-alerts.ts:1408-1416`), bee-hazard/pollination block.
- **Ledger / NAV:** soil/rotation factors price the harvest lot value; no separate soil cash
  posting at this stage (fertilizer/lime post elsewhere, stage 3).
- **Exact source symbols:** as in matrix.

## Notes

- Worst ground (waterlogged, crusted, compacted, shallow/stony, pH out of sufficiency,
  frost-pocket/hail-swath) is modelled by the listed live factors; the agent can read each before
  committing. Sunflower's 0 °C hardiness (`weather.ts:64`) is the stand-kill baseline.
- Observability of the Sclerotinia pressure is a real rotated quality drag, not catalog text
  (source-verified via `refinedRotationQualityFactor` multiplication in `agronomy.ts:2038`).
- Runtime not probed.
