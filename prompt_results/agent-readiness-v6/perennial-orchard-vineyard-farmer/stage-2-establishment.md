# Stage 2 - Establishment

Verdict: **Fully functional**.

Goal: establish on an eligible field with catalog exclusion, training validation, capital posting, IDs, NAV effect, and refusal of annual planting on the occupied field.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `establish_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:142`) | source-verified |
| Engine | `establishBlock` (`src/farmbench/engine/perennial-blocks.ts`) - priced with training system | source-verified |
| Training | `TRAINING_SYSTEM_FACTORS` (per profile) | source-verified |
| Catalog exclusion | orchard ids stay out of the annual crop catalog; planting refuses a block field | source-verified (doc + handler) |
| Occupancy | `field-work.ts#fieldWorkToolEntries` refuses `plant_field` on a field carrying a block |
| Capital/NAV | establishment posts capital and creates a NAV-bearing structure (`perennialBlockValueCents` `:278` region, `pondStructureConditionCents` style structure pricing) | source-verified |
| Ids | `blockStructureId(fieldId)` and pond-style unique allocation; duplicate establishment refused | source-verified |
| Strawberry provisional | `FAST_BEARING_PERENNIAL_PROVISIONAL` registered in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` (`:208-212`) | source-verified |

## Gate results

All applicable gates pass: eligible field, paid capital, unique IDs, NAV structure, and annual-planting exclusion.

No findings at this stage.
