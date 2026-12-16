# Verification - winter_wheat

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-04-winter-wheat.md` in full.
- Source anchors: `catalog/data/crops/winter_wheat.json`, `engine/run-config.ts`
  (`HARVEST_HORIZON_REQUIREMENTS`, `requiredHarvestHorizonDays`),
  `tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`,
  `engine/phenology.ts` (`VERNALIZATION_REQUIRED_CHILLING_HOURS`,
  `stageForStandGdd`, `advanceCropStandTick`), `engine/yield.ts#WATER_STRESS_KY`,
  `engine/harvest-moisture.ts`, `engine/storage-logistics.ts`,
  `engine/market-sale-paths.ts`, `engine/state/invariants.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon (plus a
730-day cross-year note).

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).
WW-01 is proven by source arithmetic (`year_offset: 1` + 365-day horizon) and the
engine's own 730-day requirement, not by execution.

## Result
Overall **Partially functional**; technical support is complete for autumn
establishment but the harvest half is unreachable in the benchmark horizon.
