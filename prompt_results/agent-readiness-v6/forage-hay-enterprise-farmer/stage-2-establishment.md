# Stage 2 - Establishment

Ordering forage seed and planting an eligible forage crop. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `order_input` and `plant_field` registered once | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Catalog access | Inputs are catalog-priced with `dueDay`/`etaTick`; planting before delivery returns `NEEDS_INPUT_DELIVERY` | `inputsToolEntries` (per `lat.md/tool-catalog.md`) | source-verified | Pass |
| Eligible forage set | `FORAGE_CROPS` publishes only `alfalfa` and `cover_mix`; `isForageCropId` rejects anything else with `UNKNOWN_PRODUCT` at the forage boundary | `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#isForageCropId` | source-verified | Pass (narrow by design) |
| Seed units | Planting uses the catalog crop/seed rate path; zone and legacy planting are both routed by `createPlantingWorkOrder` | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder` | source-verified | Pass |
| Field work activation | A planting order is a proposal until resources bind, or is activated immediately with `requireRunnable`; the result carries `workOrderId`, status and an `activate_work_order` hint when left pending | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Stand establishment | Production/stand data is written by the crop completion path on the tick, not by the tool call | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Pass |
| Source matching | A forage profile must match a real stand: `alfalfa` requires an alfalfa stand, cover ids require one of the cover stands, and a failed stand is refused | `forage.ts#forageSourceMatches` | source-verified | Pass |
| Rejections | Unknown crop, missing input delivery and insufficient cash are specific codes with unchanged state | `inputsToolEntries`; `createPlantingWorkOrder` | source-verified | Pass |

## Notes

- The persona's "eligible forage crop" is effectively alfalfa for a hay enterprise; `cover_mix` is a cover stand that can also be baled (source-verified `FORAGE_CROPS`).
- No forage-specific planting tool exists; establishment reuses the general planting work order, which is the correct single authority (source-verified).
