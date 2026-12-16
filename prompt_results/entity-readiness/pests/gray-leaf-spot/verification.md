# Verification - gray_leaf_spot

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-03-gray-leaf-spot.md` in full.
- Source anchors: `engine/pests.ts`, `engine/agronomy.ts`,
  `engine/crop-zones.ts`, `engine/crop-completion-harvest.ts`,
  `engine/application-constraints.ts`, `engine/beneficials.ts`, `engine/wildlife.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; wetness-driven pressure, settlement and alerts are
source-live; economics are unmeasured.
