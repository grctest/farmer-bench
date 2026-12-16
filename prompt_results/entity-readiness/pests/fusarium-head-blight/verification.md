# Verification - fusarium_head_blight

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-05-fusarium-head-blight.md` in full.
- Source anchors: `engine/pests.ts` (profile, spray windows),
  `engine/agronomy.ts`, `engine/crop-completion-harvest.ts`,
  `engine/crop-quality.ts` (`donAdjustedMycotoxinRisk`, malting grade),
  `engine/application-constraints.ts`, `engine/beneficials.ts`, `engine/wildlife.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; pressure, DON and settlement are source-live;
economics unmeasured.
