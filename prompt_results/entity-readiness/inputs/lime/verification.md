# Verification - lime

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-03-lime.md` in full.
- Source anchors: `catalog/data/products/soil_amendment.json`,
  `engine/soil.ts#applyLime`, `engine/soil-grading.ts#limeStaleStatus`,
  `tools/registry-work-order-lime.ts`, `tools/tool-codes.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the pH effect and booking bounds are source-live;
the unregistered rejection code and unit gaps are open.
