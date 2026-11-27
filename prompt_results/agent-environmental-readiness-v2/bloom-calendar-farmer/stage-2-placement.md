# Stage 2 — Placement (bloom-calendar)

**Status: working.** Placing hives beside anthesis crops raises the nectar baseline through real state.

## Design intent

`lat.md/livestock.md#Apiary` documents `bloomBonusForField` over a cut window and `harvestCapacity`; prompt §3.2 asks whether `near_bloom` placement and `bloomBonusForField` raise the baseline.

## What works

- `manageBeesPlace` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:50-233`) stores `placement`, `placementFactor` and a field seam; `apiaryPlacementFactor(site, catalog.near_bloom_placement_factor)` uses the catalog `1.15` (`catalog/data/apiary/apiary.json:28`).
- `geographyForageFactor` (`apiary-quality.ts:512-538`) rewards short distance to bloom and water; it is applied at `registry-livestock-bees-actions.ts:135-150`.
- The daily tick reads the seam field and calls `bloomBonusForField` with live crop/stage/cut ordinal (`src/farmbench/engine/bees.ts:915-937`); a blooming `BLOOM_CROPS` field in `flowering` or `grain_fill` returns `nectarMultiplier 1.25, blooming:true` (`apiary-quality.ts:722-735`), which multiplies daily nectar flow (`bees.ts:956-960`).

## What is broken / missing

- The bonus requires an `apiarySeam` with `fieldId`; a plain `site=near_bloom` with no briefing gets no field bonus. `requireStandPlan` only blocks pollination-contract colonies (`registry-apiary-upkeep.ts:118-149`), so this is a discoverability/wiring choice, not a hard block.
- `bloomBonusForField` accepts `grain_fill` as a bloom state (`:726-728`), so the bonus can persist past anthesis.

## How to fix

Make `manage_bees place` accept `fieldId` as a documented first-class argument in its description, and restrict the bonus to the `flowering` stage if the calendar is meant to be anthesis-only.
