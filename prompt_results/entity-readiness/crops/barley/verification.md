# Verification - barley

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-11-barley.md` in full.
- Source anchors: `catalog/data/crops/barley.json`, `core/units.ts`,
  `engine/crop-quality.ts` (`maltingBarleyQuality`, host groups, stored quality),
  `engine/crop-nutrients.ts` (`barleyProteinPctFromNitrogen`),
  `engine/nutrient-timing.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`,
  `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).
The malting-moisture call site was read; a full end-to-end malting sale was not
executed.

## Result
Overall **Partially functional**; malting/feed grading is state-derived; economic
viability not established.
