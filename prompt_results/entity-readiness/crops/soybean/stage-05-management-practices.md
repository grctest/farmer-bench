# Stage 05 - Management practices: best and worst (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** prepared seedbed at 140,000 seeds/ac with 0.875 stand, depth/down-force, 214 L/ha reference; scouting/label/PHI/REI; flowering pollination care; wet/frozen seedbed and untrafficable field refused; planter/sprayer calibration; unmatched header; shatter-prone combine settings; `MULCH_BONUS_CROPS` verified; no-till refuses `till`.

## Claimed behaviour

Each intervention should change persisted state, bad conditions should be refused or priced, and residue/no-till practice should reach soil state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Seedbed and down-force | Partial | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor` (8% prepared-seedbed bonus) and `#downForceEstablishmentFactor` are called only from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 1009); `plantZone` does not price them |
| Depth | Pass | `src/farmbench/engine/timing-curves.ts#planterDepthFactor` (soybean optimum 1.5 in, 0.22/in loss) |
| Population response | Pass | `src/farmbench/engine/timing-curves.ts#populationYieldFactor`; seed band 90,000-220,000 |
| Planter calibration | Pass | `configure_machine`/`calibrate_equipment`; `src/farmbench/engine/crop-interventions.ts` meter factors |
| Sprayer hygiene / drift / REI | Pass | `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome`; `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` |
| Flowering pollination care | Partial | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` is advisory; no order block |
| Wet/frozen seedbed + untrafficable | Pass | `isTrafficable`; planting reports `seedbedWetnessFactor`/`downforceWetnessFactor`; harvest work order refuses `FIELD_NOT_TRAFFICABLE` |
| Header match / combine settings | Pass | `src/farmbench/engine/machinery.ts#headerCoversCrop`, `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `#headerMismatchOutcome`, `#rockIngestionOutcome`; `COMBINE_SETTING_WINDOWS` |
| Mulch bonus | Pass | `MULCH_BONUS_CROPS` (`src/farmbench/engine/timing-curves.ts`, line 1141) includes `soybean`; consumed at `applyPlantCompletion` via `mulchBeforeTill` + `establishmentBonusPct` |
| No-till refuses till | Pass | `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`, `#TILLAGE_FORBIDDEN_OPERATIONS`; enforced at `src/farmbench/tools/registry-work-orders.ts` (line 531), coop and contractor paths |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> dispatcher -> work order -> `applyPlantCompletion` -> `plantingSeedbedFactor`/`downForceEstablishmentFactor`/`establishmentBonusPct` -> `yieldPotentialPerAcre` -> agronomy -> harvest -> `combineLossFromSettings`/`headerMismatchOutcome`.

## Findings

- SBA-13 (Medium): zoned planting skips seedbed and down-force establishment pricing. `plantZone` builds potential from `yieldPotential` with no `plantingSeedbedFactor` or `downForceEstablishmentFactor`, so a soybean planted through the default zoned path cannot earn the prepared-seedbed bonus or lose yield to bad down-force.
- SBA-05 (harvest window) and SBA-04 (zoned shatter) are cross-referenced from stages 06 and 08.

## Notes

The fs25 214 L/ha seed rate is provenance-only (`seedRateAdvisory` note in `createPlantingWorkOrder`); planting fuel is metered from machine physics, never charged from the catalog litres. No runtime probe.
