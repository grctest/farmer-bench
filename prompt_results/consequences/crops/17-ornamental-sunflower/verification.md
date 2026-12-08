# Verification — ornamental sunflower

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for year-boundary); `realism_v1` where zone/weather/pollination matters.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/sunflower_flowers.json`.
- Read `engine/crop-completion.ts` (1368–1587), `engine/flower-quality.ts` (120–255), `engine/flower-enterprise.ts` (210–379), `engine/flower-contract.ts` (40–164).
- Single-term greps for `cut_flowers|sunflower_flowers` in `water-rights.ts`, `bees.ts`, `crop-quality.ts`, `yield.ts`, `labor.ts`, `flower-contract.ts`.

## Verified
- Cut window gate, cooler gate, bunch minting, cut counter, regrowth reset, final-cut history.
- Vase-life decay and grade cascade; persisted sale grade; cull exclusion.
- Demand cap and per-day settlement de-dup.
- Sclerotinia host membership distinct from oilseed sunflower; distinct bee key; provisional frost hardiness.

## Could not verify
- Full dispatcher success (no probe).
- Hive cost-boundedness end-to-end (OS-03).
- `flowerCutCycleForYear` rollover branch (not re-read).

## Note on tooling
The `grep` tool returned inconsistent results for long alternation patterns; verification used single-term greps and direct reads.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.

## Enhancement pass

Re-verified OS-01, OS-02 and OS-03 against current source and added NEW-01. No runtime re-probe;
fixed setup unchanged (seed 1, standard, standard diversified farm, 365/730-day horizon, full
observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance).

- **Re-verified (source-verified):** OS-01 frost entries (water-rights.ts:1176, 1193; consumers
  :1253, :1324; stand kill agronomy.ts:410-423, 1789, 1842-1856); OS-02 demand cap and capacity
  refusal (flower-enterprise.ts:219-234, 297-299); OS-03 bee key and factor math
  (bees.ts:608, 646, 690-715).
- **Corrected:** OS-01 (bloom frost authority misattributed); OS-03 (hive-rental fix targets the
  wrong layer - owned-hive upkeep and contract fees already carry the cost).
- **New:** NEW-01 - `applyFlowerHarvestCompletion` passes field-total pounds as
  `harvestedYieldPerAcre` into nutrient and residue settlement (crop-completion.ts:1507-1516;
  contrast crop-completion-harvest.ts:603-615).
- **Could not verify:** full dispatcher success, hive cost attribution end-to-end and the
  `flowerCutCycleForYear` rollover branch remain runtime-only / not re-read (runtime not
  re-probed); OS-03 keeps a Needs-runtime evidence class for the cost half.
- **Grep/read queries used:** single-term greps: `sunflower` / `sunflower_flowers` in
  `water-rights.ts`, `bees.ts`, `crop-quality.ts`, `yield.ts`, `labor.ts`, `flower-contract.ts`;
  `FROST_CROP_HARDINESS_C`, `FROST_HARDINESS_PROVISIONAL_CROP_IDS`,
  `PLANTING_FROST_HARDINESS_C`, `hardinessThresholdC`, `ROTATION_PATHOGEN_HOST_GROUPS`,
  `floristDemandCapBunches`, `CAPACITY_EXCEEDED`, `settleCropNutrientsAtHarvest`,
  `residueKgHaForHarvest`, `NUTRIENT_REMOVALS`, `pollinationFactor`; reads of
  crop-completion.ts:1368-1607, 520-590; crop-completion-harvest.ts:590-630;
  flower-enterprise.ts:200-340; water-rights.ts:1155-1332; agronomy.ts:395-445, 1770-1918;
  bees.ts:596-725; nutrient-demand.ts:270-399, 440-519; crop-nutrients.ts:280-370;
  crop-quality.ts:1610-1649; lat.md/flowers.md. Note: the grep tool ignored the path filter for
  long alternation patterns (matching across all files), so location claims were re-checked with
  single-term greps and direct reads.
- **Evidence-class summary:** source-verified for all enhancement claims except OS-03 cost
  attribution (Needs-runtime); committed-artifact catalog/lat.md; runtime-probed none;
  historical none relied on.
