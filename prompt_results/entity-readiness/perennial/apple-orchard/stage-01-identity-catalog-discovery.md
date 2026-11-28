# Stage 1 — Identity, catalog exclusion and discovery — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Identity | `PERENNIAL_PROFILES.apple` (`engine/perennial-blocks.ts:36-122`) publishes Apple orchard block with chill 900h, dormant 350–70 (wrap), thinning 100–160, bearing 4y, establishment 1,800,000c/acre, 20,000 lb/acre at 45c/lb. | source-verified |
| Discovery | `isPerennialCropId`/`isTrainingSystem` (`:168-176`) admit the id; `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:441-490`) publishes `noMonetizationPath` and `yearsToBearing`. | source-verified |
| Catalog exclusion | `CROP_IDS` (`catalog/schemas.ts:43-62`) has 17 annual ids and no orchard/vineyard id; source search finds no apple in `catalog/`, so no `plant_crop` path can accept it. | source-verified |
| Display facts | All values are read from `PERENNIAL_PROFILES`; no caller-supplied label, cost or price is consumed. | source-verified |
| Strawberry tag | `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) tags only strawberry; apple is not accelerated and is not claimed to bear in-year. | source-verified |

## Findings touching this stage

- **P-07 (Economic / disclosure, open)** — No in-horizon monetization for `apple`. Fix: No code fix needed. Keep the disclosure in both read tools and in `lat.md/crops.md`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`apple`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
