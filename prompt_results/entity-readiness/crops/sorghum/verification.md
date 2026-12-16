# Verification - sorghum

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-06-sorghum.md` in full.
- Source anchors: `catalog/data/crops/sorghum.json`, `engine/yield.ts`
  (`WATER_STRESS_KY`, `waterStressCropIdFor`), `engine/phenology.ts`,
  `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/storage-logistics.ts`,
  `engine/market-sale-paths.ts`, `catalog/data/markets/markets.json`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the drought-hedge Ky is source-verified as
explicit, selected and shallower than corn's; economic viability is not established.
