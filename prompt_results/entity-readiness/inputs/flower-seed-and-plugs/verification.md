# Verification - flower seed and plugs

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md` in full.
- Source anchors: `catalog/data/products/seed.json`, `catalog/seed-populations.ts`,
  `engine/input-market.ts` (seed identity, ordering, lot minting, deposit),
  `engine/phenology.ts#createCropStand`, `catalog/economics.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; ordering and identity are source-live, but plug
planting and the population-to-stand link are open.
