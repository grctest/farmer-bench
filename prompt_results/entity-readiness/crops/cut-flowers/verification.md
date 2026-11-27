# Verification — Cut flowers (cut_flowers)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `catalog/schemas.ts:43-68` CROP_IDS (17) and FLOWER_CROP_IDS include cut_flowers; `:184-182` CuttingPlanSchema requires maturity_stage 'flowering'.
- `catalog/crops.ts#assertFlowerCropContract:140-177` enforces category flowers, stand_life_years 1, per_cut GDD, cut plan count, bunch/ac yield, bunch price, ornamental flag.
- `catalog/data/crops/cut_flowers.json:2-61` four cut windows, 5/30 C 650 per-cut, 45,000 seeds/ac, 0.82 stand, 12,000 bunch/ac, 650c/bunch.
- `catalog/seed-populations.ts:168-172` cut_flowers band 30,000-80,000; `SEED_COUNT_ROWS` has no cut_flowers component row, but seeds/ac rate resolves directly (`:207`).
- `engine/flower-contract.ts#FLOWER_SALE_UNIT, #FLOWER_HANDLING_CLASS, #flowerHarvestReady, #createFlowerCuttingState`; `engine/flower-quality.ts` state-derived grade/turgor/damage/vase life.
- `engine/crop-completion.ts:994-1042` flower stand creation with FlowerCuttingState; `:1250-1430` applyFlowerHarvestCompletion with cut-window recheck at completion, bunch lot, nutrient export via flowerBunchesToPounds, stand reset or clear after final cut.
- `engine/scheduler/capacity.ts:101-107` cut_flowers capacity entry; `catalog/data/equipment.json:741-759` flower_cutter with crop_scope [cut_flowers, sunflower_flowers].
- `engine/crop-quality.ts#advanceStoredCropQuality:1019-1079` nightly flower decay driven by persisted temperature/RH and grade ladder.
- `engine/grade-discounts.ts#GRADE_DISCOUNTS:61-64` florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65.

## Stale, absent or mis-cited symbols

- STALE: prompt says `cut_flowers` is absent and CROP_IDS has fifteen crops; source has 17 including both flower crops (CF-01).
- STALE: prompt's display name and reference magnitudes differ from `catalog/data/crops/cut_flowers.json` (CF-02).
- No `flower_cooler` infrastructure kind or bunch-capacity gate was found (CF-03).
- `WORK_ORDER_OPERATIONS` has no `flower_cut`; flower cuts settle through the harvest operation and crop-completion branch, which is a real handler.

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
