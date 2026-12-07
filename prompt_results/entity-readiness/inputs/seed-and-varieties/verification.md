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
