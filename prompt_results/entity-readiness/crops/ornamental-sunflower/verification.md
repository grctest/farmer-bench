# Verification — Ornamental sunflower (sunflower_flowers)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `catalog/schemas.ts:43-68` CROP_IDS has 17 ids incl. sunflower_flowers; FLOWER_CROP_IDS is exactly [cut_flowers, sunflower_flowers].
- `catalog/data/crops/sunflower_flowers.json:2-61` distinct name, 3 cuts Jul-Sep, 6.7/38 C 720 per-cut C-days, 18,000 seeds/ac, 0.86 stand, 5,400 bunch/ac, 900c/bunch, fs25_boosted pollination, ornamental flag.
- `catalog/seed-populations.ts:89-98` SEED_BUSHEL_CROP excludes sunflower_flowers and cut_flowers; `:173-177` its own population band; `:207` seeds/ac rate resolves without a lb/bu alias.
- `catalog/data/grain-handling.json:316-337` ornamental handling profile for sunflower_flowers with no test weight, elevator moisture or shrink gates.
- `engine/bees.ts:526-539` fs25_boosted and light sensitivities are assigned to the two flower ids; `agronomy.ts:899-909,1537` canonicalPollinationFactor feeds stand quality at flowering.
- `engine/crop-completion.ts:1250-1430` applyFlowerHarvestCompletion gates on flowerStandHarvestReady, bunch unit, flower quality overlay and cut window, resets stand between cuts.
- `engine/grade-discounts.ts:61-64` florist_a/b/c/cull ladder; `market-sale-paths.ts#settledLotPriceCents:205-290` caps at graded quote and ignores caller price.
- `engine/crop-quality.ts#advanceStoredCropQuality:1019-1079` flower nightly decay; `agronomy.ts:1597-1603` Night caller.

## Stale, absent or mis-cited symbols

- STALE: prompt says `sunflower_flowers` is absent; source has 17 crop ids and a complete flower row (OS-01).
- STALE: prompt expects no stem/bunch unit; source has `bunch/ac` yield and `bunch` price with ornamental handling.
- ROTATION_PATHOGEN_HOST_GROUPS lacks sunflower_flowers (OS-02).
- No alias into oilseed bushel/test-weight/self-heating logic was found; that part of the prompt's concern is not borne out.

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
