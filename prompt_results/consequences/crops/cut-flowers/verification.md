# Verification — cut flowers

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary), `realism_v1` for zone/weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `cut_flowers.json` → 650 GDD/cut at 5/30 C, plant Apr 1–May 20, four cut windows Jun–Sep 1–20, 12,000 bunch/ac, 650¢/bunch, 45,000 seeds/ac, 0.82 stand, N ref 130, `light` pollination, flags `row_crop,pollination_dependent,ornamental`; 10 stems/bunch, 0.8 lb/bunch (`src/farmbench/engine/flower-contract.ts:46-62`).
2. Cut gating [source-verified]: `flowerCutWindowAllows` (`src/farmbench/engine/flower-contract.ts:113`), `flowerHarvestReady` (130), `createFlowerCuttingState` (162).
3. Quality [source-verified]: `flowerHarvestGrade` (`src/farmbench/engine/flower-quality.ts:56`), `evaluateFlowerQuality` (85), `advanceFlowerQuality` (153), `flowerLotGrade` (225), `persistedFlowerSaleGrade` (235); `NO_COOLER_TEMPERATURE_C = 24`, `NO_COOLER_RH_PCT = 55` (145-146).
4. Sales/disposal [source-verified]: `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts:470`), `flowerDemandHeadroom` (447), `floristDemandCapBunches` (430), `disposeFlowerLot` (680), `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25` (49), `FLOWER_BUNCH_ONLY_CODE` (52), `flowerDemandRolloverSnapshot` (765).
5. Frost [source-verified]: `FROST_CROP_HARDINESS_C.cut_flowers = 2` (`src/farmbench/engine/weather.ts:76`), provisional list (`src/farmbench/engine/water-rights.ts:1203-1205`).
6. Pathogen group [source-verified]: `cut_flowers: 'sclerotinia'` (`src/farmbench/engine/crop-quality.ts:1669`).
7. Rollover replay [source-verified]: `assertFlowerCutRolloverReplay` (`src/farmbench/engine/crop-zones.ts:1110`).

## Replay and year-boundary assertions (to run when authorized)

- Miss one of four windows → no retroactive bunches and no free later cut.
- Warm hold → monotone grade cascade to `cull`; every outlet refuses; disposal posts once.
- Day 365/730: cut counter, cull grade, demand settlements and lot decay not reset.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
