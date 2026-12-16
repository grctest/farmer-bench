# Stage 4 - Stone damage and bruise dockage at harvest

## What works (source-verified)

- Stone load is a bounded 0..3 field scalar seeded from texture at opening and
  reducible by the stone-pick operation.
- At harvest, `stoneBruiseDockagePct(stoneLoad) * stoneDockageSensitivityForCrop`
  docks quality for stone-sensitive crops (`crop-completion-harvest.ts` line
  915), and `stoneDamageProbability(stoneLoad)` drives a seeded harvester
  repair charge (line 499, `8,500 * max(1, stoneLoad)` cents on a hit, stream
  `stones.damage`).
- Stone load feeds `soilGradingQualityFactor` too, so it lowers yield as well as
  docking grade.

## Gaps for an agent

- The pre-harvest stone survey and the picking action exist, but the harvest
  result does not attribute the dockage/repair to stone load explicitly, so the
  agent cannot verify that picking paid (Low).
- Stone sensitivity per crop is engine-owned and not published in the crop
  guide (Low). Fix: include `stoneSensitivity` and the current stone load in
  `get_crop_guide`/`get_field_status`.

## Verdict

**Functional**: stones really damage machinery and dock harvest quality.
