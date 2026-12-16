# Verification - weed-tool ladder and resistance

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/weed-03-weed-resistance.md` in full.
- Source anchors: `engine/application-constraints.ts` (`resistanceFactorAfterSpray`
  and constants), `engine/agronomy.ts#fieldMoaResistance`,
  `engine/spatial-nutrients-spray-health.ts`, `engine/pests.ts#projectResistanceTrajectory`,
  `tools/registry/field-work-resistance.ts`, `engine/state/invariants.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; current-season resistance settles, the
multi-season projection is unwired, and economics are unmeasured.
