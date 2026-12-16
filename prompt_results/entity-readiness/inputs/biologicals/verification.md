# Verification - mycorrhizal_inoculant / seed_treatment

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-06-biologicals.md` in full.
- Source anchors: `engine/soil-amendments.ts` (profiles, caps, record lifecycle),
  `engine/crop-completion.ts#applyPlantCompletion`,
  `catalog/data/products/soil_amendment.json`, `engine/agronomy.ts`,
  `tools/tool-codes.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; both biological profiles are source-live; the
unregistered code and cap bypass are open.
