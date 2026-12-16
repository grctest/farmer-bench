# Verification - potato_pvy / potato_blackleg

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-07-potato-provisional-diseases.md` in full.
- Source anchors: `engine/pests.ts` (`PEST_PROFILES` potato rows and their
  comment, profile-selection loop, provisional filtering), `engine/crop-quality.ts`,
  `engine/crop-completion-harvest.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; both profiles resolve separately, but late
blight owns the first-match settlement path and the provisional grade effects are
explicitly unclaimed.
