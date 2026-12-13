# Stage 2 - Placement: hives, bloom bonus, near-bloom factor

Verdict: **PARTIAL**. Placement is live and priced, but whether a field counts
as a bloom source depends on a hand-maintained list that disagrees with the
pollination list, and the bloom bonus only exists for seamed colonies.

## What works

- `manage_bees action=place` dispatches to `manageBeesPlace`
  (`registry-livestock-bees-actions.ts` 90-292) and writes `placement`,
  `placementFactor`, `placementConfigured` and a landscape-derived
  `geographyBasis`.
- `apiaryPlacementFactor` (`bees.ts` 180-188) gives `near_bloom` the catalog
  factor `near_bloom_placement_factor` (1.15 in
  `catalog/data/apiary/apiary.json` 28) and 1 for yard/spray-adjacent.
- Geography is derived from the seam, not caller labels:
  `apiaryGeographyFromLandscape` (`apiary-quality.ts` 608-632) sets bloom
  distance 0 when the linked field is a bloom crop, water distance from the
  water check/site kind, shade and windbreak from a stand plan/stand id; the
  four caller geography keys are echoed as `ignoredArgs`
  (`registry-livestock-bees-actions.ts` 190-195, 280-282).
- `bloomBonusForField` (`apiary-quality.ts` 850-894) returns a 1.25 nectar
  multiplier for a standing bloom crop at flowering/grain-fill (or unknown
  stage), a 0.3 dearth floor inside the 45-day cut window, and 0.7/1.0
  otherwise.

## What is broken for an agent

1. `BLOOM_CROPS` (`apiary-quality.ts` 824-831) is `canola`, `sunflower`,
   `pumpkin`, `potato`, `alfalfa`, `cover_mix`. `CROP_POLLINATION`
   (`bees.ts` 636-657) additionally treats `soybean`, `dry_bean`,
   `sugar_beet`, `cut_flowers` and `sunflower_flowers` as pollination crops,
   while `potato` is a bloom crop with no pollination sensitivity. A hive
   placed beside a flowering flower crop is told "field between blooms:
   dearth rations". See F33-05.
2. The bloom multiplier is only computed when the colony has a seam field:
   `bloomMultiplier` is initialised to 1 and only changed inside
   `if (seam?.fieldId !== undefined)` (`bees.ts` 1260-1286). A colony placed
   with `near_bloom` but no `fieldId` gets the 1.15 placement factor and no
   bloom bonus at all. See F33-04.
3. `place` is one-shot: a second call is refused once
   `placementConfigured === true` (`registry-livestock-bees-actions.ts`
   106-112); the agent must use `reposition`, which is a separate paid action.

## Fix

- Derive one bloom-source id set from the crop catalog (a nectar/pollination
  flag per crop) and use it for both `BLOOM_CROPS` and `CROP_POLLINATION`
  (F33-05).
- Compute `bloomMultiplier` from the nearest bloom field even when no seam
  exists, or state in the placement response that no bloom link is active
  (F33-04).
