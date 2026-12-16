# Verification - weed seedbank

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/weed-01-weed-seedbank.md` in full.
- Source anchors: `engine/soil.ts` (`advanceWeedSeedbank`, `decayHerbicideCarryover`,
  `projectWeedSeedbank`), `engine/agronomy.ts`, `engine/application-constraints.ts`,
  `engine/observe-alerts.ts`, `tools/registry/observability.ts`,
  `engine/state/invariants.ts#assertFieldChemicalState`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; live dynamics and control economics are
source-verified; the projection stays advisory by design and economics are unmeasured.
