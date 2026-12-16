# Verification - cut_flowers

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-16-cut-flowers.md` in full.
- Source anchors: `catalog/data/crops/cut_flowers.json`, `flowers.md` authorities,
  `engine/flower-contract.ts`, `engine/flower-quality.ts`,
  `engine/flower-enterprise.ts` (demand constants), `engine/crop-completion.ts`
  (`applyFlowerHarvestCompletion`), `engine/infrastructure-assets.ts` (cooler),
  `tools/registry/storage.ts#holdFlowers`, `engine/grade-discounts.ts`,
  `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; bunch-unit, per-cut and cooler mechanics are
source-live; demand capacity and rain damage are open; economic viability not
established.
