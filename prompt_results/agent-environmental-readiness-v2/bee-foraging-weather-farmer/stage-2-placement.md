# Stage 2 — Placement (bee-foraging-weather)

**Status: working.** `manage_bees action=place` mutates real placement state and writes the field seam that gates weather-exposed nectar.

## Design intent

`lat.md/livestock.md#Apiary` documents site grading via `assessHiveSiting`/`geographyForageFactor` and bloom nectar via `bloomBonusForField`; `lat.md/catalog-domains.md` pins apiary tuning constants.

## What works

- `manageBeesPlace` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:50-233`) validates `site` (`yard|near_bloom|spray_adjacent`), applies `hiveMoveStress`, computes `geographyForageFactor` from distance-to-bloom/water/shade/windbreak and stores `placement`, `placementFactor`, `placementConfigured=true` (`:135-161`). A field-linked seam is written through `upsertApiarySeam` (`:162-169`).
- `near_bloom_placement_factor = 1.15` comes from the live catalog (`src/farmbench/catalog/data/apiary/apiary.json:28`) and reaches `placementFactor`.
- The daily apiary tick reads the seam (`src/farmbench/engine/bees.ts:834-843`), calls `assessHiveSiting` when `siteKind` is present, and applies a `sitingHazard` (with a 0.15 fallback for `spray_adjacent`) to both nectar flow and forage weather (`bees.ts:909-972`).
- `bloomBonusForField` is called with the seam field's crop, stage and cut ordinal (`bees.ts:915-937`), so choosing a field beside anthesis crops sets the weather-exposed nectar baseline.

## What is broken / missing

- A stand plan is required only for colonies reserved for pollination contracts (`registry-apiary-upkeep.ts#requireStandPlan:118-149`); a honey-only apiary can place freely, which is correct for this persona.
- If the agent places with only `site=near_bloom` and no `fieldId`/`siteKind`, no seam exists, so `bloomBonusForField` is skipped and the wildflower-calendar gap factor is not applied (see stage 3). This is perception/wiring, not a dead tool.

## How to fix

Include `fieldId` (and `siteKind`) in `manage_bees action=place` calls to bind the nectar baseline; optionally have `place` accept `site=near_bloom` without a seam but still derive a field from the nearest blooming field so the calendar applies.
