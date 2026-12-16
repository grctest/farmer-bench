# Verification - cover_mix

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-15-cover-mix.md` in full.
- Source anchors: `catalog/data/crops/cover_mix.json`, `engine/intercropping.ts`,
  `engine/soil.ts` (`coverCropNitrogenCredit`, residue fate),
  `engine/scoring.ts#soilServiceCreditCents`, `engine/harvest.ts#harvestToInventory`,
  `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the unsellable-by-design loop and the service
credit are source-live; the flat-credit and zoned-parity leads remain.
