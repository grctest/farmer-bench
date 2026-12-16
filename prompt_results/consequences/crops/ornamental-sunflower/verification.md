# Verification — ornamental sunflower

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary), `realism_v1` for zone/weather/pollination seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `sunflower_flowers.json` → 720 GDD/cut at 6.7/38 C, plant May 1–Jun 15, three cut windows Jul/Aug/Sep 5–25, 5,400 bunch/ac, 900¢/bunch, 18,000 seeds/ac, 0.86 stand, N ref 95, `fs25_boosted`, flags `row_crop,pollination_dependent,ornamental`; 8 stems/bunch, 1.2 lb/bunch (`src/farmbench/engine/flower-contract.ts:46-62`).
2. Cut gating [source-verified]: `flowerCutWindowAllows` (`src/farmbench/engine/flower-contract.ts:113`), `flowerHarvestReady` (130).
3. Quality [source-verified]: `flowerHarvestGrade` (`src/farmbench/engine/flower-quality.ts:56`), `advanceFlowerQuality` (153), `flowerLotGrade` (225), `persistedFlowerSaleGrade` (235).
4. Sales/disposal [source-verified]: `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts:470`), `floristDemandCapBunches` (430), `disposeFlowerLot` (680), `flowerDemandRolloverSnapshot` (765), `FLOWER_BUNCH_ONLY_CODE` (52).
5. Frost [source-verified]: hardiness 2 °C (`src/farmbench/engine/weather.ts:77`), provisional list (`src/farmbench/engine/water-rights.ts:1203-1205`).
6. Pathogen group [source-verified]: `sunflower_flowers: 'sclerotinia'` (`src/farmbench/engine/crop-quality.ts:1666`).
7. Rollover replay [source-verified]: `assertFlowerCutRolloverReplay` (`src/farmbench/engine/crop-zones.ts:1110`).

## Replay and year-boundary assertions (to run when authorized)

- Miss one of three windows → no retroactive bunches and no free later cut.
- Warm hold → monotone cascade to `cull`; every outlet refuses; disposal posts once.
- Attempt bushel conversion of a bunch lot → `FLOWER_BUNCH_ONLY` refusal.
- Day 365/730: cut counter, cull grade, demand settlements and lot decay not reset.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
