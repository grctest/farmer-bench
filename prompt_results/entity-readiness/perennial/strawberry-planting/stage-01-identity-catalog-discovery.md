# Stage 1: Identity, catalog exclusion and discovery — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| strawberry profile loads | `perennial-blocks.ts#PERENNIAL_PROFILES:106-121` | source-verified | PASS |
| guards admit id/training systems | `perennial-blocks.ts#isPerennialCropId:169`, `#isTrainingSystem:174` | source-verified | PASS |
| profile discloses provisional tag | `tools/registry/perennial-blocks.ts:499-501` | source-verified | PASS |
| no orchard id in annual catalog | `catalog/schemas.ts#CROP_IDS` | source-verified | PASS — strawberry absent |

**Trace:** nine field_work tools declared once (`tools/registry/perennial-blocks.ts:137-590`); closed schemas with `cropId`/`crop`/`crop_id` (`:203` consumed); `TOOL_REGISTRY` enforces uniqueness; provider/schema/availability gates expose them; pure reducers in `perennial-blocks.ts:216-710`; `postLedgerEntry` single-writes; `perennialBlockView:754-790` feeds status and `observe-views.ts:2666`. Dispatcher paths **not re-probed**.

Design intent from `lat.md/crops.md` is **committed-artifact** only. Related: ST-01 (provisional band has no haircut).
