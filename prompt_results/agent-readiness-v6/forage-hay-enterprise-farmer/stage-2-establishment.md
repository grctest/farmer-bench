# Stage 2 - Establishment

Verdict: **Fully functional**.

Goal: order seed and plant an eligible forage crop with catalog access, seed units, work-order activation and stand establishment - using the actual `FORAGE_CROPS` set.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Eligible crops | `FORAGE_CROPS` (`src/farmbench/engine/forage.ts:73`), `isForageCropId` (`:102`), `ForageCropId` closed union | source-verified |
| Seed | `order_input` (`inputs.ts:158`) with delivery ETA | source-verified |
| Planting | `plant_field` -> planting work order (`createPlantingWorkOrder`), alfalfa/forage profiles in the crop catalog; stand established on D/E completion | source-verified |
| Field binding | forage fields capped at `MAX_FORAGE_FIELDS` 24 (`forage.ts:191`); a forage plan is required for bale work | source-visible |
| Recovery | `SEED_INVENTORY_SHORTAGE` alert with `order_input`; `NEEDS_INPUT_DELIVERY` refusal | source-verified |

## Gate Results

All applicable gates pass: the closed crop set is the authority and a caller cannot plant an unsupported forage id as forage.

No findings at this stage.
