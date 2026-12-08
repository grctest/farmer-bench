# Verification — seed and varieties

## Fixed evidence setup

- Seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour: **not re-probed**.

## Verified (source-verified)

- 17 seed SKUs in `seed.json`; 13 variety ids in `varieties.json`.
- Product catalog validates price, unit and provenance and rejects duplicate ids / unknown suppliers.
- `order_input` derives variety premiums, enforces refuge/COD/stock gates, posts cash once and delivers inventory.
- `seedRateSeedsPerAcre` and `seedPopulationForCrop` convert catalog rates to populations and are used by planting.
- Variety traits resolve into the stand and the variety yield factor is applied.
- Planting rejections (plant-back residue, refuge, funds) leave state unchanged.

## Not verified

- Exact planting seed-consumption path line (traced at a high level; the plant tool delegates to `createPlantingWorkOrder`).
- Runtime yield/economic outcome and second-season persistence.
- Location of the realism seed table (SV-04).

## Queries / reads used

- `grep "\"id\": \"seed-"` in `seed.json` and `varieties.json`
- `grep "seedPopulationForCrop|seedRateSeedsPerAcre"`
- `grep "varietiesForCrop|rankVarietiesCanonical|rankVarieties\("`
- `grep "population|seedsPerAcre|plantsPerAcre"` in `engine/state`
- Reads: `catalog/products.ts`, `catalog/seed-populations.ts`, `engine/varieties.ts`, `engine/input-market.ts:560-1100`, `tools/registry/inputs.ts:120-600`, `tools/registry/field-work.ts:250-530`, `engine/crop-completion.ts:418-456,1015-1054`, `engine/state/invariants.ts:980-990`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: the prompt's SKU/variety counts and the `realism/seed_skus.json` reference, both cross-checked and found stale.

## Enhancement pass

Re-verified each finding against current source (no tests, harness, model provider or lat CLI run; runtime not re-probed).

- SV-01 confirmed: `catalog/data/products/seed.json` has 17 `seed-*` ids; `catalog/data/varieties/varieties.json:5-125` has 13 ids.
- SV-02 confirmed: `CropStand` (`engine/phenology.ts:147-237`) persists only `populationFactor`; `state/invariants.ts:985-987` validates it; only the canola final-stand target is published (`engine/crop-completion.ts:1029-1034`).
- SV-03 confirmed: `engine/varieties.ts:30-186` covers 8 crops; `CROP_IDS` (`catalog/schemas.ts:43-61`) has 17, so pumpkin, dry_bean, barley, sugar_beet and cover_mix have no variety.
- SV-04 corrected: the stub exists at `src/farmbench/catalog/data/realism/seed_skus.json:1-12` (one provisional rule, estimate/low) - the original report searched a non-existent root `realism/`.
- SV-05 corrected: duplicate ids are `corn_early_95rm`, `canola-early-1000gdd` and `canola-full-1100gdd`; `rankVarietiesCanonical` still concatenates both sources (`engine/varieties.ts:322-326`).
- NEW-01: `varietyTraitRatings` (`catalog/varieties.ts:173-185`) has no caller anywhere in `src/farmbench`.
- Could not verify: runtime population/economic outcome or second-season persistence (no dispatcher probe authorized).

Queries / reads used in this pass: globs for `realism/**` and `prompts/**/*seed*`; grep of `"id":` in `seed.json` and `varieties.json`; grep of `seedsPerAcre|populationFactor` in `engine/state`; grep of `varietyOrderAvailability|varietySeedCostCentsPerAcre|varietyTraitRatings|selectStripTrialVarieties|stripTrialVarietyPair`; reads of `engine/varieties.ts`, `catalog/varieties.ts`, `catalog/seed-populations.ts:180-279`, `catalog/schemas.ts:35-94`, `engine/crop-completion.ts:1000-1069`, `engine/phenology.ts:137-286`, `engine/state/invariants.ts:960-1009`, `catalog/data/realism/seed_skus.json`.

Evidence-class summary for the enhancement pass: source-verified for every disposition; committed-artifact none; runtime-probed none; historical only the prompt counts and stub reference.
