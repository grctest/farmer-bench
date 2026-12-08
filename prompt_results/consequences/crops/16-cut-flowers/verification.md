# Verification — cut flowers

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for year-boundary); `realism_v1` where zone/weather matters.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/cut_flowers.json`.
- Read `engine/crop-completion.ts` (1368–1587).
- Read `engine/crop-completion-harvest.ts` (390–429).
- Read `engine/flower-quality.ts` (120–255).
- Read `engine/flower-enterprise.ts` (210–379).
- Read `engine/flower-contract.ts` (40–164).
- Single-term greps: `applyFlowerHarvestCompletion`, `flowerCut`, `FLOWER_STEMS_PER_BUNCH`, `cut_flowers` in `water-rights.ts`.

## Verified
- Cut window gate, cooler gate, bunch minting, cut counter, regrowth reset, final-cut history.
- Vase-life decay, grade cascade, persisted sale grade, cull exclusion.
- Demand cap, per-day settlement de-dup, `QUALITY_REFUSED` → `sell_direct`.
- Sclerotinia host membership; provisional frost hardiness.

## Could not verify
- Full dispatcher success (no probe).
- `flowerCutCycleForYear` rollover branch (not re-read).
- Cooler-full contention path in detail.

## Note on tooling
The `grep` tool returned inconsistent results for long alternation patterns; verification relied on single-term greps and direct file reads.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.

## Enhancement pass

Re-verified CF-01, CF-02, CF-03 against current source and added NEW-01. No runtime re-probe;
fixed setup unchanged (seed 1, standard, standard diversified farm, 365/730-day horizon, full
observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance).

- **Re-verified (source-verified):** CF-01 frost entries (water-rights.ts:1175, 1192;
  consumers :1253, :1324; stand kill agronomy.ts:410-423, 1789, 1842-1856); CF-02 symbol homes
  (phenology.ts:314; labor.ts:193; callers crop-completion.ts:1410, 1528); CF-03 demand cap and
  capacity refusal (flower-enterprise.ts:219-234, 297-299, 470-535).
- **Corrected:** CF-01 (flowering-stand frost authority misattributed); CF-02 (definition
  locations).
- **New:** NEW-01 - `applyFlowerHarvestCompletion` passes field-total pounds as
  `harvestedYieldPerAcre` into nutrient and residue settlement (crop-completion.ts:1507-1516;
  contrast crop-completion-harvest.ts:603-615).
- **Could not verify:** full dispatcher success, cooler-full contention in detail and the
  `flowerCutCycleForYear` rollover branch remain runtime-only / not re-read (runtime not
  re-probed).
- **Grep/read queries used:** single-term greps (no long alternation): `cut_flowers`,
  `FROST_HARDINESS_PROVISIONAL_CROP_IDS`, `FROST_CROP_HARDINESS_C`, `PLANTING_FROST_HARDINESS_C`,
  `hardinessThresholdC`, `ROTATION_PATHOGEN_HOST_GROUPS`, `floristDemandCapBunches`,
  `CAPACITY_EXCEEDED`, `persistedFlowerSaleGrade`, `disposeFlowerLot`, `flowerCutCycleForYear`,
  `flowerCutHoursForAcres`, `cutsThisYear`, `settleCropNutrientsAtHarvest`,
  `residueKgHaForHarvest`, `cropNutrientRemovalKgHa`; reads of crop-completion.ts:520-590,
  1368-1607; crop-completion-harvest.ts:590-630; flower-enterprise.ts:200-340, 450-539;
  flower-quality.ts:225-255; water-rights.ts:1155-1332; agronomy.ts:395-445, 1770-1918;
  nutrient-demand.ts:270-399, 440-519; crop-nutrients.ts:280-370; lat.md/flowers.md. Note: the
  grep tool ignored the path filter for long alternation patterns (matching across all files), so
  location claims were re-checked with single-term greps and direct reads.
- **Evidence-class summary:** source-verified for all enhancement claims; committed-artifact
  catalog/lat.md; runtime-probed none; historical none relied on.
