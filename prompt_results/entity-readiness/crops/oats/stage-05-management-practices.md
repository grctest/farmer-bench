# Stage 05 - Management practices: best and worst (`oats`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** prepared early-spring seedbed at 2.5 bu/ac, 0.85 stand, depth/down-force, 340 L/ha reference; scouting, label/PHI/REI; compatible companion where used as a nurse crop; wet/frozen seedbed and untrafficable field refused; planter calibration (especially bu/ac conversion); sprayer calibration; unmatched header; combine speed; mulch/no-till; no-till refuses `till`; nurse-crop option changes persisted state.

## Claimed behaviour

Management actions should mutate persisted state, and bad conditions should be refused or priced.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Seedbed / down-force | Partial | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor`, `#downForceEstablishmentFactor` only from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; not in `plantZone` |
| Depth | Pass | `src/farmbench/engine/timing-curves.ts#planterDepthFactor` (oats 1.5 in, 0.2/in) |
| Planter calibration | Pass | `configure_machine`/`calibrate_equipment`; meter establishment factor |
| Sprayer efficacy / REI | Pass | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome` |
| Wet/frozen seedbed | Pass | trafficability + seedbed wetness; cold-seedbed `settlementRisk` |
| Header / combine settings | Pass | `headerCoversCrop`, `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome` |
| Mulch bonus | Pass | `MULCH_BONUS_CROPS` includes `oats`; consumed in `applyPlantCompletion` |
| No-till refuses till | Pass | `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`; `src/farmbench/tools/registry-work-orders.ts` (line 531) |
| Nurse-crop option persists | Partial | generic `plant_intercrop` / `terminate_intercrop` records; no oats-specific nurse profile |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> dispatcher -> work order -> `applyPlantCompletion` (seedbed/down-force/mulch/depth) -> stand. Companion: `plant_intercrop` -> `src/farmbench/engine/intercropping.ts#plantIntercrop` -> persisted companion record.

## Findings

- OA-06 (Medium): zoned planting skips seedbed/down-force pricing.

## Notes

The fs25 340 L/ha seed rate is provenance-only (`seedRateAdvisory`). No runtime probe.
