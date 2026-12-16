# Verification - dry_bean_sclerotinia

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md` in full.
- Source anchors: `engine/pests.ts`, `engine/crop-completion-harvest.ts`
  (`sclerotiniaHarvestSettlement`), `engine/crop-quality.ts` (host groups),
  `engine/agronomy.ts`, `engine/application-constraints.ts`, `engine/beneficials.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; Sclerotinia settlement for both hosts is
source-live; economics unmeasured.
