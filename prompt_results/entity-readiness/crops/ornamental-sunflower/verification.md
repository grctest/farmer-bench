# Verification - sunflower_flowers

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-17-ornamental-sunflower.md` in full.
- Source anchors: `catalog/data/crops/sunflower_flowers.json`,
  `catalog/data/crops/sunflower.json`, `engine/flower-contract.ts`,
  `engine/flower-quality.ts`, `engine/flower-enterprise.ts`, `engine/bees.ts`,
  `engine/crop-quality.ts` (host groups, rotation), `engine/crop-completion.ts`,
  `engine/market-sale-paths.ts`, `engine/infrastructure-assets.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the id separation and bunch-unit settlement are
source-verified; demand capacity and weather damage gaps are open.
