# Verification - sunflower

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-07-sunflower.md` in full.
- Source anchors: `catalog/data/crops/sunflower.json`, `engine/bees.ts`,
  `engine/crop-quality.ts` (host groups, rotation intervals),
  `engine/agronomy-field-weather.ts#canonicalPollinationFactor`,
  `engine/crop-completion-harvest.ts`, `engine/harvest.ts`,
  `engine/market-sale-paths.ts`, `engine/markets.ts#marketPriceUnit`,
  `engine/storage-logistics.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; pollination and Sclerotinia seams are live;
economic viability not established.
