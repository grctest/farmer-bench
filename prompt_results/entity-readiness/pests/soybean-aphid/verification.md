# Verification - soybean_aphid

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-02-soybean-aphid.md` in full.
- Source anchors: `engine/pests.ts` (profiles and live/advisory split),
  `engine/agronomy.ts`, `engine/crop-completion-harvest.ts`,
  `engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `engine/beneficials.ts#beneficialSuppression`, `engine/wildlife.ts#wildlifeFieldFactor`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; pressure, settlement and beneficial suppression
are source-live; economics are unmeasured.
