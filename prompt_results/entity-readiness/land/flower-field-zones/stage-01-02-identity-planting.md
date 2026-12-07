# Stages 1–2: identity/zone creation and per-zone planting

## Stage 1: Identity, catalog and zone creation

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Flower ids in CROP_IDS | `catalog/schemas.ts:43-61` includes `cut_flowers`, `sunflower_flowers` | source-verified |
| Flower subset | `catalog/schemas.ts:68` `FLOWER_CROP_IDS` | source-verified |
| Flower membership test | `catalog/schemas.ts:92` (pure `CROP_IDS` membership) | source-verified |
| Catalog files | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json` (with `cutting.expected_cuts_per_year` 4 / 3) | source-verified |
| Zone bounds | `field-zones.ts` `FIELD_ZONES_MIN/MAX` 1–6, `assertFieldZones` | source-verified |
| Zone builders | `field-zones.ts:483-493` samples/plan | source-verified |
| Commit | `field-zones.ts:465-527` `createFieldZones` | source-verified |
| Zone state carries stand | `field-zones.ts:523` `{ zones, zoneHistories, zoneSoils }` | source-verified |

The prompt's claimed **Critical** ("`CROP_IDS` does not admit the flower crops")
is **not** a current defect: both ids are present. No finding recorded.

Stage 1 verdict: **fully functional** for identity and zone creation.

## Stage 2: Per-zone planting and identity

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Plant | `crop-zones.ts:466-573` `plantZone` | source-verified |
| Validate | `crop-zones.ts:322` `validateZonePlant` | source-verified |
| Planter parity | `crop-zones.ts:575` `zoneStandPlanterParity` | source-verified |
| Commit | `crop-zone-commit.ts:349-394` `plantZone`; `:191` `applyZoneDECommit`; `isZoneDEOp` | source-verified |
| Fan-out | `zone-fanout.ts` `parseZoneScope`, `planPlantFanout` | source-verified |
| Flower cutting plan passed | `crop-zone-commit.ts:370-377` `cuttingPlan: catalogCrop.cutting`, `yieldUnit` from catalog | source-verified |
| Per-zone prior history | `crop-zone-commit.ts:388-390` `priorHistory: zone.priorCropHistory` | source-verified |

The commit path passes the catalog cutting plan and catalog yield unit for flower
crops, so a zone is planted with the flower identity rather than a bushel
default. The stand's `yieldUnit` falls back to `'bu'` only when the caller omits
it (`crop-zones.ts:544`); the live commit does not omit it for flowers.

Stage 2 verdict: **fully functional** for the live commit path.
