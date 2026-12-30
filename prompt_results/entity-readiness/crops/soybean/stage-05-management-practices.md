# Stage 5 — Management practices: best and worst

**Outcome:** functional (source-verified), with Low finding SB-08 (cold-seedbed
gate is advisory) and a note that the `fs25` 214 L/ha rate is provenance-only.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Catalog seed rate 140,000 seeds/ac, final stand 0.875; 214 L/ha is provenance-only | source-verified | `crops/soybean.json`; `get_crop_guide` `fs25ReferenceNote` | pass |
| No-till / strip-till field refuses `till`/`plow` | source-verified | `engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageSystemForbids`; `tools/registry-work-orders.ts` `TILLAGE_SYSTEM_CONFLICT` | pass |
| `MULCH_BONUS_CROPS` includes `soybean` and is consumed | source-verified | `engine/timing-curves.ts#MULCH_BONUS_CROPS`; harvest residue path | pass |
| Scouting required before a spray on a crop with a pest profile | source-verified | `tools/registry/field-work-resistance.ts#SCOUT_REQUIRED`; `crop-operations`/`agronomy` | pass |
| Label/PHI/REI and pollinator/hive gates; `strict` label blocks | source-verified | `tools/registry/field-work.ts` (spray); `engine/crop-completion-harvest.ts` PHI -> sample grade; `engine/bees.ts#bloomSprayHiveRisk` | pass |
| Planter population error and calibration change stand/yield | source-verified | `tools/registry-work-order-planting.ts#seedPopulationOutcome`; `engine/crop-completion.ts` `populationFactor` | pass |
| Planter depth/downforce persisted; combine settings windows | source-verified | `tools/registry-work-order-planting.ts`; `engine/machinery.ts#COMBINE_SETTING_WINDOWS`; `registry-work-order-harvest.ts` | pass |
| Header crop-scope and mismatch outcome | source-verified | `engine/machinery.ts#headerCoversCrop`; `engine/harvest.ts#headerMismatchOutcome` | pass |
| Combine too fast / aggressive cracks/shatters and docks | source-verified | `engine/harvest.ts#combineLossFromSettings`, `#crackedGrainDockPct` (machinery); `applyCombineLoss` in `machinery-system.ts` | pass |
| Blocked work is recoverable, not paid-and-forgotten | source-verified | work-order refusal returns unchanged state + `enablingTool`; `activate_work_order`; `cancel_work_order` | pass |
| Wet/frozen seedbed trafficability block | source-verified | `tools/registry-work-order-planting.ts` `FIELD_NOT_TRAFFICABLE`; `engine/soil.ts#soilTrafficabilityReason` | pass |
| Cold seedbed gate | source-verified | `tools/registry-work-order-planting.ts#plantingSeedbedAssessment`; `crop-zones.ts#validateZonePlant` (warn-only) | SB-08 |

## End-to-end trace

- **Tools**: `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`,
  `harvest_field`, `set_tillage_system`, `configure_machine`,
  `start_work_order`, `activate_work_order`, `scout_field`, `manage_workforce`.
- **Reachability**: work-order tools are phase-gated; machine/operator
  certification and capacity are checked by `createWorkOrder` /
  `activateWorkOrder`.
- **Engine mutation**: accepted orders build effect data; completion handlers
  apply soil/crop state (population, spray label/REI/PHI, untiled conflicts,
  harvest losses).
- **Recovery**: refusals return the prior state and an enabling tool; order
  cancellations and re-activation are available (`cancel_work_order`,
  `activate_work_order`).

## Notes

- The prompt's "214 L/ha of planting operations" is a catalog provenance field
  (`fs25_reference_seed_rate`); the live planted population is 140,000 seeds/ac.
- No-till refusal is enforced by the tillage policy rather than silently
  accepted.
- Cold seedbed is warn-and-book in both planting shapes (SB-08); the hard
  freeze block comes from trafficability below 2 °C.

