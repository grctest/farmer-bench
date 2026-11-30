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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity catalog discovery**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
