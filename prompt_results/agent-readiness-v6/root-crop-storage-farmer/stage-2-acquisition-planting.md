# Stage 2 - Acquisition and planting

Seed purchase and planting for potatoes and sugar beets. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `order_input` and `plant_field` registered once | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Catalog IDs | `seed-potato` (cents/lb) and `seed-sugar_beet` (cents/seed) exist as catalog seed products | `src/farmbench/catalog/data/products/seed.json:182,198` | source-verified | Pass |
| Seed units | Planting uses the catalog crop seeding rates and the input lot units; a non-bushel crop is not silently priced as bushels | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/engine/input-market.ts` | source-verified | Pass |
| Delivery timing | Inputs are delivered next morning (`dueDay`/`etaTick`); planting before delivery returns `NEEDS_INPUT_DELIVERY` | `inputsToolEntries` (per `lat.md/tool-catalog.md`) | source-verified | Pass |
| Rotation spacing | Planting acceptance applies rotation rules from field history, so a root crop on a too-recent root field is refused/narrowed rather than silently accepted | `src/farmbench/engine/field-history.ts#rotationAcceptance`; `src/farmbench/engine/crop-zones.ts:1533` | source-verified | Pass |
| Work-order activation | Planting is proposed or bound through `maybeActivateCropWorkOrder`; a pending order carries `activate_work_order` | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Field eligibility | Unknown field, fish-pond field, energy field and occupied stand are refused with specific codes | `fieldWorkToolEntries`; `src/farmbench/tools/registry-work-orders.ts` guards | source-verified | Pass |
| Rejections | Insufficient cash/input and unknown product are specific, non-destructive codes | `inputsToolEntries`; `createPlantingWorkOrder` | source-verified | Pass |

## Notes

- Root crops share the general planting path; there is no root-specific planting tool, which keeps one authority for stand creation (source-verified).
- Seed units differ (lb vs seeds), so the audit does not assume a single unit across the two crops (source-verified catalog).
