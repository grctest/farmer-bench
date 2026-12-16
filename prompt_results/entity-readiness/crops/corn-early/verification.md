# Verification - corn_early

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared read, once).
- `prompts/plan-prompt/crops-02-corn-early.md` in full.
- Source anchors: `catalog/data/crops/corn_early.json`, `catalog/schemas.ts`,
  `engine/timing-curves.ts` (`PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS`,
  `NON_RMA_FINAL_PLANTING_DAYS`, `FINAL_PLANTING_DAYS`),
  `engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `engine/yield.ts#waterStressCropIdFor`,
  `engine/varieties.ts#VARIETIES`, `engine/specialty-contracts.ts#specialtyIdentityGates`,
  `engine/phenology.ts`, `engine/harvest.ts`, `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), ruleset `realism_v1`, canonical opening `standard`, 365-day horizon.

## Not done
No tests, no check chain, no live provider, no dispatcher probe (no authorization).
CE-02 was resolved by direct source reading; CE-03 was confirmed by reading
`RMA_CROP_PROFILES.corn_early` and `NON_RMA_FINAL_PLANTING_DAYS`.

## Result
Overall **Partially functional**; technical support complete for the shared loop;
economic viability not established.
