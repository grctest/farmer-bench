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
