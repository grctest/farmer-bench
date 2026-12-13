# Stage 01 - Identity, catalog and discovery

**Verdict: Fully functional.** Every identity fact resolves from the catalog, is unique to `canola`, and is discoverable through registered read tools.

## Claim under test

Catalog ID `canola`, display name `Canola/rapeseed (spring type)`, the very small 5.5 lb/ac seed rate, a 0.65 stand fraction, `fs25_boosted` pollination, a 5/30 C 1,100 GDD basis, a 60 bu/ac ceiling and 1,050 c/bu price, a distinct specialty oil programme, and no confusion with a winter type.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog row and display name | Present | `catalog/data/crops/canola.json` - `id: "canola"`, `name: "Canola/rapeseed (spring type)"` | source-verified |
| Loader resolves it | Live | `catalog/crops.ts#loadCropCatalog` (filename must equal id), `#findCropDefinition` | source-verified |
| `CROP_IDS` includes it | Live | `catalog/schemas.ts:51` | source-verified |
| 5.5 lb/ac seed rate | Live | `canola.json` `seed_rates [{5.5, lb/ac}]`; `seed-populations.ts#seedPopulationForCrop` -> `seedRateSeedsPerAcre` uses the 110,000 seeds/lb row = 605,000 seeds/ac, inside the 300,000-1,200,000 band, `accepted: true` | source-verified |
| 0.65 stand fraction | Present and priced | `typical_final_stand_fraction: 0.65`; applied to yield at `crop-completion.ts:1006` (canola branch) and to the target population at planting | source-verified |
| Pollination / storage flags | Present | flags `pollination_dependent`, `storage_sensitive`; `pollination_effect: "fs25_boosted"` | source-verified |
| GDD basis unique | Present | `base_c 5`, `upper_c 30`, `to_maturity_c_days 1100`, `basis: "season"`, `vernalization_included: false` | source-verified |
| Yield and price | Present | `yield_ceiling 60 bu/ac`, `base_price 1,050 c/bu`; `marketPriceUnit('canola')` = `bu` (default profile unit) | source-verified |
| Spring type, not winter | Present | only one `canola` id; `vernalization_included: false` means `stageForStandGdd` never gates it; `winter_wheat` is the only long-day vernalizing crop | source-verified |
| Specialty oil programme | Present | `SPECIALTY_PROGRAMME_TERMS` row `canola_oil`, approved SKU `seed-canola` (exists in `products/seed.json`), 120 c/bu provisional premium, documents incl. `oil_quality_spec` | source-verified |
| Discovery through `get_crop_guide` | Live | `observability.ts#getCropGuide` publishes window, GDD target, stages, `stageAliasMap` for canola, `oilseedPollination` prose and the specialty economics band | source-verified |
| Discovery through `get_field_status` | Live | `getFieldStatus` (order 1.5, phase `*`) publishes stage, GDD, population, predicted flowering, pollination at flowering and rotation pressure | source-verified |

## Trace

- Tools: `get_crop_guide` and `get_field_status` (observe domain, phase `*`) -> read-only projections of catalog + state.
- Registration: `tools/registry/observability.ts#observabilityToolEntries`; `tools/registry.ts#TOOL_BY_NAME` rejects duplicates.
- Seed/population: `catalog/seed-populations.ts#seedPopulationForCrop`, asserted at catalog load by `#assertSeedPopulations`.
- Price unit: `engine/markets.ts#marketPriceUnit('canola')` = `bu`; base 1,050 c/bu from the catalog.

## Notes

- The 110,000 seeds/lb count row is tagged `estimate/low`; it is a population guardrail, not a calibrated seed count.
- Canola has no `row_crop`/`stubble_crop` flag, unlike sunflower; residue handling therefore uses the generic residue fraction rather than a stubble-specific one.
