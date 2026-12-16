# Verification - fertilizer-p2o5 / fertilizer-k2o

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md` in full.
- Source anchors: `catalog/data/products/fertilizer.json`, `engine/fertilizer.ts`,
  `engine/soil.ts` (`applyNutrients`, `phosphorusPotassiumRunoffKgHa`),
  `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `tools/tool-codes.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; application and runoff are source-live; the
unregistered rejection code is a real Medium defect.
