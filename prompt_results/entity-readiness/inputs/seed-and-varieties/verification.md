# Verification - seed-* / variety ids

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-07-seed-and-varieties.md` in full.
- Source anchors: `catalog/data/products/seed.json`, `catalog/seed-populations.ts`,
  `engine/varieties.ts`, `engine/input-market.ts`, `engine/phenology.ts`,
  `engine/crop-zones.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; seed ordering and planting identity are
source-live; variety coverage and the realism SKU table are open.
