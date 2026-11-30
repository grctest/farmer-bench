# Stage 1: Identity, catalog exclusion and discovery — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| cherry profile loads with published facts | `perennial-blocks.ts#PERENNIAL_PROFILES:85-100` | source-verified | PASS |
| guards admit id/training systems | `perennial-blocks.ts#isPerennialCropId:169`, `#isTrainingSystem:174` | source-verified | PASS |
| `get_perennial_profiles` discloses facts | `tools/registry/perennial-blocks.ts:459-513` | source-verified | PASS |
| no orchard id in annual catalog | `catalog/schemas.ts#CROP_IDS` | source-verified | PASS — cherry absent |

**Trace:** nine field_work tools declared once (`tools/registry/perennial-blocks.ts:137-590`); closed schemas with `cropId`/`crop`/`crop_id` aliases (`:203` now consumed); `TOOL_REGISTRY` enforces uniqueness; `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` expose them; handlers are pure reducers in `perennial-blocks.ts:216-710`; ledger single-writes via `postLedgerEntry`; `perennialBlockView:754-790` feeds field status and `observe-views.ts:2666`. Dispatcher paths **not re-probed**.

Design intent from `lat.md/crops.md` is **committed-artifact** only. Related: CH-01 (five-year gate disclosed pre-commitment).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity catalog discovery**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
