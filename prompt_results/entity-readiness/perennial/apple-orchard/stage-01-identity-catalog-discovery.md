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
