# Verification - waterhemp

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-08-waterhemp.md` in full.
- Source anchors: `engine/pests.ts`, `engine/application-constraints.ts`
  (`WEED_TOOL_ECONOMICS`, `weedToolDecision`, `weedPassChargeCents`,
  `resistanceFactorAfterSpray`, `carryoverPlantBackMet`), `engine/soil.ts`
  (`advanceWeedSeedbank`, `decayHerbicideCarryover`), `engine/agronomy.ts`,
  `engine/crop-zones.ts`, `engine/beneficials.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the weed ladder, seedbank and resistance are
source-live; economics unmeasured.
