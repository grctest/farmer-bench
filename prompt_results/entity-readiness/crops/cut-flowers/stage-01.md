# Stage 01 — Identity, catalog and discovery

## Scope

Intended id `cut_flowers` ("Cut flowers — repeat-cut bouquet flowers"), loaded by the catalog, `CROP_IDS` membership, per-cut Celsius GDD basis, four cuts, `flowering` maturity, bunch unit/price, seed/plug SKU and a discovered guide/field readout.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 60) and `#FLOWER_CROP_IDS`; `src/farmbench/catalog/data/crops/cut_flowers.json`; `get_crop_guide` and `get_field_status` single entries in `src/farmbench/tools/registry/observability.ts` |
| Reachable | partial | `get_crop_guide` returns the row for any crop, but does **not** publish the four cut windows, `expected_cuts_per_year`, or maturity stage (F-07) |
| Executed | pass (source) | `loadCropCatalog` → `parseCropCatalog`; `findCropDefinition` resolves the row; no placeholder/shadow registration |
| Effective | pass | `yieldUnit`/`base_price.unit` are `bunch` and `bunch/ac`; `gdd.basis = 'per_cut'`, `base_c 5`, `upper_c 30`, `to_maturity_c_days 650`; `cutting.expected_cuts_per_year = 4`, `maturity_stage = 'flowering'` |
| Observable | partial | guide shows `gdd`, `yieldCeiling`, `basePriceUnit`, `harvestMonths`, seed rates, varieties; hides the cut plan (F-07) |
| Settled/durable | pass | identity is catalog-derived; no caller label reaches harness (`findCropDefinition` rejects unknown ids) |
| Repeatable | pass (source) | catalog reload is deterministic; second season reuses the same row |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `get_crop_guide` (`action: get_crop_guide`, `phase: '*'`); `get_field_status` | source-verified |
| Schema | `get_crop_guide` input `{crop, cropId, crop_id}`; output `catalogDetail.gdd`, `harvestMonths`, `yieldCeiling`, `basePriceUnit`, `varieties`, `handlingProfile` | source-verified |
| Registration | `src/farmbench/tools/registry/observability.ts` (single entry, order resolved in `TOOL_REGISTRY`); `providerVisibleTools()` admits it; not placeholder | source-verified |
| Availability predicate | domain `observe`, phase `*`; always callable | source-verified |
| Handler | `observability.ts` `get_crop_guide` invoke → `findCropDefinition(context.catalog.crops, crop)` | source-verified |
| Engine mutation | none (read) | source-verified |
| Scheduler/Night caller | none (read) | source-verified |
| Persisted state/invariants | `catalog.crops.crops` immutable; `CROP_IDS` order matches filenames | source-verified |
| Observation/alert | `get_field_status` publishes `flowerCutting` block only after planting | source-verified |
| Ledger/NAV | none at this stage | source-verified |
| Exact symbols | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`; `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_YIELD_UNIT`, `#FLOWER_GRADES`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_NET_WEIGHT_LB_PER_BUNCH`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#seedRateSeedsPerAcre`; `src/farmbench/engine/varieties.ts#varietiesForCrop` | source-verified |

## Detail

- Catalog row: category `flowers`, `stand_life_years 1`, cutting plan (4 cuts, windows Jun 1–20 / Jul 1–20 / Aug 1–20 / Sep 1–20), planting Apr 1–May 20 (optimal Apr 10–May 5), seed rate 45,000 seeds/ac, `typical_final_stand_fraction 0.82`, `yield_ceiling` 12,000 bunch/ac, `base_price` 650c/bunch, `water_sensitivity_peak: "flowering"`, `pollination_effect: "light"`, `nitrogen_reference_lb_ac: 130`.
- Seed identity: `seed-cut_flowers` (8c/seed) and `plug-cut_flowers` (45c/cell) in `src/farmbench/catalog/data/products/seed.json`; varieties `cut_flowers_mixed_early` / `cut_flowers_mixed_full`; population band 30,000–80,000 seeds/ac (`seedPopulations`).
- Display-name drift: catalog `name` is `"Annual cut flowers (mixed bedding)"`, not the prompt's `"Cut flowers — repeat-cut bouquet flowers"` (F-13, Low).

## Status

**Pass with gaps** — identity, units, catalog and seed identity are real and engine-owned; discovery of the four-cut plan is missing (F-07). Evidence: `source-verified`; runtime not probed.
