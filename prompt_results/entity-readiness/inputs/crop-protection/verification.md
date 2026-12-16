# Verification - crop protection SKUs

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-08-crop-protection.md` in full.
- Source anchors: `catalog/data/products/crop_protection.json`,
  `engine/application-constraints.ts` (labels, rate block, resistance),
  `engine/crop-operations.ts#applySprayWorkOrder`,
  `tools/registry-work-orders.ts#createSprayWorkOrder`,
  `engine/sprayer-hygiene.ts`, `tools/tool-codes.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; label gates and resistance are source-live, but
the rate spelling bypass is a High defect.
