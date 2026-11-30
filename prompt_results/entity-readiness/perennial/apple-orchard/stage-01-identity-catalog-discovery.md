# Stage 1 — Identity, catalog exclusion and discovery — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Identity | `PERENNIAL_PROFILES.apple` (`engine/perennial-blocks.ts:37-52`): 900 chill, dormant 350–70 wrap, thinning 100–160, bearing 4y, 1,800,000¢/ac, 20,000 lb/ac @45¢. | source-verified |
| Discovery | `isPerennialCropId`/`isTrainingSystem` (`:169-176`); `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:459-513`) publishes windows, cost/price and `noMonetizationPath`. | source-verified |
| Catalog exclusion | No apple in `catalog/schemas.ts#CROP_IDS`; no `plant_crop` path accepts an orchard id. | source-verified |
| Display facts | All values from `PERENNIAL_PROFILES`; no caller-supplied label/cost/price consumed. | source-verified |
| Provisional tag | `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) tags only strawberry; apple is not accelerated. | source-verified |

Findings: P-07 (economic/disclosure — no in-horizon monetization). Anchors: `perennial-blocks.ts#PERENNIAL_PROFILES`, `#isPerennialCropId`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`; `catalog/schemas.ts#CROP_IDS`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity catalog discovery**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
