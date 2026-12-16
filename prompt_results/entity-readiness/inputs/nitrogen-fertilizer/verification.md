# Verification - fertilizer-n

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-01-nitrogen-fertilizer.md` in full.
- Source anchors: `catalog/data/products/fertilizer.json`, `engine/fertilizer.ts`,
  `engine/soil.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`,
  `engine/nutrient-timing.ts`, `engine/input-market.ts`, `engine/crop-operations.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; purchase, application and retention are
source-live; schema polish and economics are open.
