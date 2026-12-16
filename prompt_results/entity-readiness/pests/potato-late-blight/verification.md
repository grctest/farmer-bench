# Verification - potato_late_blight

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-06-potato-late-blight.md` in full.
- Source anchors: `engine/pests.ts` (`PEST_PROFILES`, profile-selection loop,
  provisional filtering, settlement), `engine/agronomy.ts`,
  `engine/crop-completion-harvest.ts`, `engine/crop-quality.ts`
  (`potatoBlightPressure`, `potatoBlightQuality`), `engine/application-constraints.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; first-match determinism, pressure and grade
settlement are source-live; economics unmeasured.
