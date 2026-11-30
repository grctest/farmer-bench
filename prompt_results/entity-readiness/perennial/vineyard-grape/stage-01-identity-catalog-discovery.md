# Stage 1 — Identity, catalog exclusion and discovery — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Identity | `PERENNIAL_PROFILES.grape` (`engine/perennial-blocks.ts:53-68`): 700 chill, dormant 345–60, thinning 110–170, bearing 3y, 2,200,000¢/ac, 8,000 lb/ac @80¢. | source-verified |
| Discovery | `isPerennialCropId`/`isTrainingSystem` (`:169-176`); `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:459-513`). | source-verified |
| Catalog exclusion | No grape in `catalog/schemas.ts#CROP_IDS`; no `plant_crop` path accepts it. | source-verified |
| Display facts | All values from `PERENNIAL_PROFILES`; no caller-supplied label/cost/price. | source-verified |
| Provisional tag | `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) tags only strawberry; grape not accelerated. | source-verified |

Findings: P-07 (disclosure). Anchors: `perennial-blocks.ts#PERENNIAL_PROFILES`, `#isPerennialCropId`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`; `catalog/schemas.ts#CROP_IDS`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity catalog discovery**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year grape sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
