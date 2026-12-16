# Verification - mineral-mix / sheep-mineral

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-11-mineral-mix-species-safety.md` in full.
- Source anchors: `catalog/data/products/feed.json`,
  `engine/livestock-nutrition.ts` (copper constants, `assessCopperPoisoning`,
  withdrawal, dosing cap), `engine/livestock-sale-gate.ts#livestockSaleGate`,
  `engine/scoring.ts#computeNav`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the species gate, toxicity and withdrawal are
source-live; same-day dosing and the write-off gap are open.
