# Verification - pumpkin

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-09-pumpkin.md` in full.
- Source anchors: `catalog/data/crops/pumpkin.json`, `engine/yield.ts`
  (`WATER_STRESS_KY`, `kyForCropStage`), `engine/scheduler/capacity.ts`
  (`HAND_HARVEST_LABOUR`), `engine/timing-curves.ts` (contract lists),
  `engine/crop-quality.ts` (`produceHoldingLoss`, `advanceStoredCropQuality`),
  `engine/crop-completion-harvest.ts`, `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; hand harvest, pollination and produce holding are
source-live; the Ky gap and stand haircut are open; economics not established.
