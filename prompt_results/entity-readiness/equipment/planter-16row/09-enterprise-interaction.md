# 09 — Interaction with the crop enterprise it serves

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Completion route | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | `effectData.kind === 'plant_crop'` → `applyPlantCompletion` | source-verified |
| Other hook | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | does **not** handle plant (returns state for `plant`); the plant stand is created only through the work-order hook | source-verified |
| Stand persistence | `applyPlantCompletion` → `createCropStand` | persists `cropStand` with `populationFactor`, `targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi`, `plantingDay/Year`, `seedQuality`, valuation | source-verified |
| Field history | `writeCarryOverFieldMarker` | records rotation/carry-over history for the field | source-verified |
| Population error | calibration stamp | `populationFactor` thinned by `(1 − seedErrorPct)`; `seedQuality` by `(1 − emergencePenalty)` | source-verified |
| Compaction | `compactionAfterPass` | effective implement weight (stamped option weight → catalog 4500 kg fallback) drives `compaction` on every planted acre | source-verified |
| Options | `src/farmbench/engine/machinery.ts` (`MACHINE_FACTORY_OPTIONS`) | `no_till_coulter` (plant, 250 kg, 45,000 c), `precision_seed_meter` (plant, 40 kg, 85,000 c); `parseAcquisitionOptions` validates them against the capability list | source-verified |
| Precision meter | `PRECISION_METER_ESTABLISHMENT_FACTOR = 1.03` | applied in `applyPlantCompletion` when installed | source-verified |
| Stand parity helper | `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | exported, **zero callers** | source-verified |
| Observation | `get_field_status` | reads the persisted stand and compaction | source-verified |

## Trace

`create_planting_work_order` → `effectData.kind = 'plant_crop'` → scheduler
completes → `applyCropWorkOrderCompletion` → `applyPlantCompletion` reads the
bound planter's calibration stamp → computes `planterPopulationFactor` and
`seedQuality` → calls `compactionAfterPass` with the implement weight → writes
`field.cropStand` and the carry-over history → the field stands feed later
valuation and harvest.

## Findings tied to this stage

- **F-P16-03** (Medium) — `no_till_coulter` is an option-only stub: it adds
  250 kg of weight and 45,000 c of price but grants no no-till capability and
  has no residue/seedbed effect. Its only consequence is compaction.
- **F-P16-06** (Low) — `zoneStandPlanterParity` is exported with zero callers;
  the "planter-stand parity authority" has no consumer and is not a loop.

## Verdict rationale

The plant-to-stand loop is real and persisted (population, depth, history,
compaction), and the calibration seam is consumed. `no_till_coulter` and the
uncalled parity helper are the gaps.

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
