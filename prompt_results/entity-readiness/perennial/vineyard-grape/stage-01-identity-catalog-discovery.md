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
