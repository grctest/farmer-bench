# Verification - oats

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-05-oats.md` in full.
- Source anchors: `catalog/data/crops/oats.json`, `core/units.ts`
  (`BUSHEL_WEIGHT_POUNDS`), `catalog/seed-populations.ts`,
  `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts` (straw lot),
  `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/timing-curves.ts`,
  `engine/market-sale-paths.ts`, `catalog/data/markets/markets.json`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; technical support complete; economic viability
not established.
