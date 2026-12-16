# Verification - soybean

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-03-soybean.md` in full.
- Source anchors: `catalog/data/crops/soybean.json`, `catalog/seed-populations.ts`,
  `engine/crop-zones.ts` (`LEGUME_N_CREDIT_LB_AC`, `legumeNCreditForCrop`),
  `engine/crop-completion-harvest.ts`, `engine/crop-zone-commit.ts`,
  `engine/crop-quality.ts` (`refinedRotationQualityFactor`,
  `rotationQualityCreditEligibleSuccessor`),
  `engine/crop-completion.ts` (final-stand block), `engine/calibrated-weather.ts`
  (`soybeanShatterBushelsPerAcre`, `soybeanEmcMoisturePct`),
  `engine/harvest-moisture.ts`, `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; technical support complete; economic viability
not established.
