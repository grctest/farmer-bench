# Stage 1 — Identity, catalog exclusion and discovery — Peach orchard block

Verdict: **Fully functional (source-verified)**. Entity: `peach`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Identity | `PERENNIAL_PROFILES.peach` (`engine/perennial-blocks.ts:69-84`): 800 chill, dormant 350–60, thinning 90–150, bearing 3y, 1,500,000¢/ac, 15,000 lb/ac @50¢. | source-verified |
| Discovery | `isPerennialCropId`/`isTrainingSystem` (`:169-176`); `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:459-513`). | source-verified |
| Catalog exclusion | No peach in `catalog/schemas.ts#CROP_IDS`; no `plant_crop` path accepts it. | source-verified |
| Display facts | Values from `PERENNIAL_PROFILES`; no caller-supplied label/cost/price. | source-verified |
| Provisional tag | `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) tags only strawberry; peach not accelerated. | source-verified |

Findings: P-07 (disclosure). Anchors: `perennial-blocks.ts#PERENNIAL_PROFILES`, `#isPerennialCropId`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`; `catalog/schemas.ts#CROP_IDS`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
