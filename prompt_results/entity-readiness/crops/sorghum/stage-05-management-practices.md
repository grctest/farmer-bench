# Stage 05 - Management practices: best and worst (`sorghum`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** warm seedbed at 70,000 seeds/ac, 0.85 stand, depth/down-force, 35 L/ha reference; scouting, label/PHI/REI; residue plan compatible with stubble; cold/wet seedbed and untrafficable field refused; planter/sprayer calibration; unmatched header; combine speed; mulch/no-till; no-till refuses `till`; corn header accepts sorghum.

## Claimed behaviour

Management should mutate persisted state, and the sorghum header should be accepted rather than penalised.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Seedbed / down-force | Partial | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor`, `#downForceEstablishmentFactor` only from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; not in `plantZone` |
| Depth | Pass | `src/farmbench/engine/timing-curves.ts#planterDepthFactor` (1.5 in, 0.24/in) |
| Planter calibration | Pass | `configure_machine`/`calibrate_equipment`; meter establishment factor |
| Sprayer efficacy / REI | Pass | `agronomy-spray-efficacy.ts#sprayEfficacyForField`; `crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome` |
| Wet/cold seedbed | Pass | 12 C soil gate (`soilTemperatureGate`), trafficability, seedbed wetness factors |
| Header scope for sorghum | Pass | `src/farmbench/catalog/data/equipment.json` `corn_header_8row.crop_scope` includes `sorghum`; `src/farmbench/engine/machinery.ts#headerCoversCrop` accepts it |
| Combine settings | Pass | `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `#COMBINE_SETTING_WINDOWS` |
| Mulch bonus | Pass | `MULCH_BONUS_CROPS` includes `sorghum`; consumed in `applyPlantCompletion` |
| No-till refuses till | Pass | `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`; `src/farmbench/tools/registry-work-orders.ts` (line 531) |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> dispatcher -> work order -> `applyPlantCompletion` (seedbed/down-force/mulch/depth) -> stand. Harvest: `createHarvestWorkOrder` -> scheduler binds a corn header -> `headerCoversCrop` -> `applyHarvestCompletion`.

## Findings

- SG-06 (Medium): zoned planting skips seedbed/down-force pricing.

## Notes

The 35 L/ha fs25 rate is provenance-only. The corn header is a genuine sorghum-capable header, so the prompt's concern is resolved. No runtime probe.
