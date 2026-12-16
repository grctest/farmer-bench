# Verification - herbicide carryover

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/weed-02-herbicide-carryover.md` in full.
- Source anchors: `engine/soil.ts#decayHerbicideCarryover`,
  `engine/application-constraints.ts` (`carryoverPlantBackMet`,
  `carryoverPlantBackDays`, `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`),
  `tools/registry/field-work.ts`, `engine/agronomy.ts`, `engine/state/invariants.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; decay and the plant-back gate are source-live;
the advisory gap is open and economics are unmeasured.
