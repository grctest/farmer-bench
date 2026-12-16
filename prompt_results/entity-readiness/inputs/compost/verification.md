# Verification - compost

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-04-compost.md` in full.
- Source anchors: `engine/soil-amendments.ts` (`AMENDMENT_PROFILES`,
  `applySoilAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`,
  `amendmentNitrogenCredit`, `amendmentDurationDays`, `isActiveAmendment`),
  `catalog/data/products/soil_amendment.json`, `engine/agronomy.ts`,
  `tools/tool-codes.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the amendment effect is source-live; the
unregistered code and record-lifecycle gaps are open.
