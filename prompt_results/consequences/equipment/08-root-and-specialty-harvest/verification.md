# Verification

## Run identity

seed 42, `standard`, "standard diversified farm", 365 days (730 recommended), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Verified (source-verified)

- Catalog ids: `flower_cutter:749`, `potato_harvester_2row:864`, `beet_defoliator_lifter:891` (`src/farmbench/catalog/data/equipment.json`).
- `rootFrostExposureLossPct` (`src/farmbench/engine/crop-quality.ts:471`), `flowerCutWindowAllows` (`engine/flower-contract.ts:113`), `flowerHarvestGrade` (`engine/flower-quality.ts:55`).
- Root storage tools and clamp economics: `src/farmbench/tools/registry/storage.ts:159`, `:1856`, `:2204`, `:2604`.
- `rootStructureConditionFactor`/`rootOccupancyCwt` (`engine/storage-logistics.ts:216`, `:253`).

## Not verified

- No run; no probe. Specialist parts lead, calibration depth, fire/spill, demand/refusal propagation, 730-day cellar carryover, replay idempotency.

## Queries

- `export (function|const) (stoneBruiseDockagePct|rootFrostExposureLossPct|flowerCutWindowAllows|flowerHarvestGrade|...)` over `engine`.
- Catalog id grep over `catalog/data/equipment.json`.

## Evidence summary

source-verified: catalog ids, root/flower quality helpers, clamp/root-store economics. runtime-probed: none. historical: none.

## Enhancement pass

Re-verified (source-verified, no runtime probe):

- `equipment.json:749` (`flower_cutter`), `:864` (`potato_harvester_2row`),
  `:891` (`beet_defoliator_lifter`) - catalog contains all three with the
  audited capabilities/scopes.
- `crop-quality.ts:471-534` (`rootFrostExposureLossPct`/`applyRootFrostExposure`),
  live from `agronomy.ts:2146` at Night; `flower-contract.ts:113`;
  `flower-quality.ts:55`.
- `storage.ts:2204` (`store_root_crop`), `:2604` (`configure_root_store`),
  `:1856` (`protect_clamp` action), `:1317-1335` (`hold_flowers` capacity gate
  and cooler stamp).
- `crop-completion.ts:1445, 1479-1486, 1537-1558` and `harvest.ts:915-926`:
  flower harvest checks cooler existence only and mints the lot without
  `storageStructureId`.
- `crop-quality.ts:1241-1289` and `flower-quality.ts:153-176`: decay uses the
  stamped `holdingTempC` even with no linked cooler structure.

Could not re-verify: specialist parts-lead/fire/spill chains, 730-day clamp
carryover, replay idempotency - these need a runtime probe that is not
authorized.

Queries used: `flower_cutter|potato_harvester_2row|beet_defoliator_lifter`,
`rootFrostExposureLossPct|applyRootFrostExposure`,
`flowerCutWindowAllows|flowerHarvestGrade|flowerCoolingGate|flowerCoolerCapacityGate`,
`rootStructureConditionFactor|rootOccupancyCwt|fundRootStore|nextRootStructureId`,
`flowerLotHoldingFailed`, `evaluateFlowerQuality|advanceFlowerQuality|flowerLotGrade|settleFloristDemand`,
`cut_flowers|SPECIALTY_FOR_OPERATION`, `WORKER_SPECIALTIES|WorkerSpecialtyId`,
`name: 'protect_clamp'|name: 'store_root_crop'|name: 'configure_root_store'`.

Evidence-class summary: all enhancement claims source-verified; runtime not
re-probed (seed 42, standard, "standard diversified farm", 365 days).
