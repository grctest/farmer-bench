# Stage 05 - Management practices: best and worst (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** autumn seedbed at 1.35M seeds/ac, 0.85 stand, depth/down-force, 308 L/ha reference; Feekes-timed fungicide; scouting, label/PHI/REI; wet/frozen seedbed and untrafficable field refused; planter/sprayer calibration; unmatched header; mulch/no-till credit; no-till refuses `till`; a Feekes-timed spray cannot be replaced by an arbitrary calendar spray with the same effect.

## Claimed behaviour

Management choices should mutate persisted state and bad choices should be refused or priced.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Seedbed / down-force | Partial | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor`, `#downForceEstablishmentFactor` only from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; not in `plantZone` |
| Depth | Pass | `src/farmbench/engine/timing-curves.ts#planterDepthFactor` (optimum 1.5 in, 0.2/in) |
| Planter calibration | Pass | `configure_machine`/`calibrate_equipment`; meter establishment factor |
| Sprayer efficacy / REI | Pass | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome` |
| Fungicide timing matters | Pass | `fusariumTimingAdjustment` at harvest keys on `fungicideSprayedAtHead`; a pre-head or post-head spray does not earn head timing
| Feekes-timed vs arbitrary label | Partial | timing is derived from completed sprays and predicted flowering, not from a caller label; but no Feekes-scale marker or wheat spray window exists (WW-06) |
| Wet/frozen seedbed | Pass | trafficability + seedbed wetness factors; planting reports cold-seedbed `settlementRisk` |
| Header / combine settings | Pass | `headerCoversCrop`, `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome` |
| Mulch bonus | Pass | `MULCH_BONUS_CROPS` includes `winter_wheat`; consumed in `applyPlantCompletion` |
| No-till refuses till | Pass | `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`; `src/farmbench/tools/registry-work-orders.ts` (line 531) |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> dispatcher -> work order -> `applyPlantCompletion` (seedbed/down-force/mulch/depth) -> stand. Spray: `spray_field` -> `applySprayWorkOrder` -> efficacy/REI/drift. Harvest: combine/header gates.

## Findings

- WW-09 (Medium): zoned planting does not price seedbed or down-force, so the default zoned path cannot reward a prepared autumn seedbed or punish bad down-force.
- WW-06 (Medium) also belongs here: no Feekes-timed wheat spray window.

## Notes

The 308 L/ha fs25 seed rate is provenance-only; planting fuel is metered from machine physics. No runtime probe.
