# Placement

## Scope

`manage_bees place`, `bloomBonusForField`, `near_bloom_placement_factor`; does placing hives beside anthesis crops raise the nectar baseline?

## What works

- `manage_bees action=place` validates the site against `yard | near_bloom | spray_adjacent` (`src/farmbench/engine/bees.ts#isApiaryPlacement`) and writes `placement`, `placementFactor`, `placementConfigured` and a persisted seam when `fieldId`/`siteKind`/`standPlanId` are passed (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`, `parseHiveBriefing`). `evidence: source-verified, runtime-probed` (P4).
- `near_bloom` multiplies the nectar baseline by `catalog.apiary.colony.near_bloom_placement_factor` (1.15) through `apiaryPlacementFactor`, then by the seam-derived `geographyForageFactor` (`distanceToBloomKm` 0 for a `BLOOM_CROPS` stand, water 0/0.95, sheltered shade/windbreak). `evidence: source-verified, runtime-probed` (P4: factor 1.092 with `waterDistanceKm=1`; 1.15 with `waterCheckPassed:true`).
- `bloomBonusForField` returns `nectarMultiplier: 1.25, blooming: true` for a `BLOOM_CROPS` stand at `stage` `flowering`/`grain_fill` (`src/farmbench/engine/apiary-quality.ts#bloomBonusForField`). `evidence: source-verified, runtime-probed` (P2).
- The tick multiplies `daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1 - sitingHazard)` for seamed colonies, so placement and bloom compound (`src/farmbench/engine/bees.ts`, `createApiarySystem`). `evidence: source-verified`.
- Measured one-day honey gain at day 150 (same weather): bloom + near_bloom 0.21040 kg vs bloom + yard 0.18295 kg (+15.0%) vs vegetative/blackout 0.05050 kg. `evidence: runtime-probed` (P2).

## What is broken or missing

1. **[Medium] `BLOOM_CROPS` contains unreachable ids and the apiary ignores perennial blocks.** `BLOOM_CROPS = ['potato', ...Object.keys(CROP_POLLINATION)]` includes `apple`, `almond`, `cucumber`, `melon`, `berry` — none are annual `CROP_IDS` (`src/farmbench/catalog/schemas.ts#CROP_IDS`), and the apiary tick reads only `field.cropStand?.cropId` (`src/farmbench/engine/bees.ts`). An apple orchard (`field.perennialBlock`) therefore never grants a bloom bonus or geography lift to an adjacent hive, yet the shared table implies it would. `evidence: source-verified`.
2. **[Low] `near_bloom` is honoured without any field link.** `apiaryPlacementFactor('near_bloom')` returns 1.15 even when the colony has no seam; `apiaryGeographyFromLandscape` then returns the neutral `DEFAULT_APIARY_GEOGRAPHY`. The hive earns the full placement lift while foraging on the wildflower calendar only. `evidence: source-verified`.
3. **[Low] Placement schema omits `site`.** `manage_bees` input schema advertises `site_kind` but the handler reads `site`; an agent must recover from the `VALIDATION_ERROR`/`allowedSites` payload. `evidence: runtime-probed` (P10).
4. **[Low] `place` is one-shot.** `placementConfigured` locks the colony, so any later move must go through `reposition` (which is correct) but the error text on a second `place` does not name the enabling tool. `evidence: source-verified` (`manageBeesPlace`).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
- Outcome: **Works** — placement visibly raises the nectar baseline; fix F8 covers the unreachable bloom ids.
