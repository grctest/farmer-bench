# Stage 01 - Identity, catalog and discovery

**Verdict: Fully functional.** Every identity fact the prompt names resolves from the catalog, is unique to `sunflower`, and is discoverable through a registered read tool. No identity finding.

## Claim under test

The catalog ID is `sunflower`, display name `Sunflowers`, with 22,000 seeds/ac, a `fs25_boosted` pollination flag, a 6.7/38 C 1,200 C-day basis, a 2,200 lb/ac ceiling and a 25 c/lb price stored and settled in pounds, plus a distinct specialty oil programme.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog row and display name | Present | `src/farmbench/catalog/data/crops/sunflower.json` - `id: "sunflower"`, `name: "Sunflowers"` | source-verified |
| Loader resolves the row | Live | `src/farmbench/catalog/crops.ts#loadCropCatalog` reads one JSON per crop and requires the filename to equal `id`; `#findCropDefinition` resolves by id | source-verified |
| `CROP_IDS` includes it | Live | `src/farmbench/catalog/schemas.ts:50` lists `'sunflower'` in the closed 17-id union | source-verified |
| Seed population 22,000/ac | Live | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` returns the `seeds/ac` rate unchanged (22,000); band 12,000-40,000, `accepted: true`; `assertSeedPopulations` runs at catalog load | source-verified |
| Pollination / row / stubble / storage flags | Present | `sunflower.json` flags `row_crop`, `stubble_crop`, `pollination_dependent`, `storage_sensitive`; `pollination_effect: "fs25_boosted"` | source-verified |
| GDD basis unique | Present | `sunflower.json` `base_c 6.7`, `upper_c 38`, `to_maturity_c_days 1200`, `basis: "season"`, `vernalization_included: false`; `assertCanonicalGddUnits` rejects unit-ambiguous rows | source-verified |
| Yield and price stored in pounds | Present | `yield_ceiling { quantity: 2200, unit: "lb/ac" }`, `base_price { amount_cents: 25, unit: "lb" }`; the stand unit is `yield_ceiling.unit.split('/')[0]` = `lb` at `src/farmbench/engine/crop-completion.ts:1135`; `src/farmbench/engine/markets.ts#MARKET_PRICE_UNITS.sunflower = 'lb'` | source-verified |
| Distinct from ornamental sunflower | Present | `src/farmbench/engine/flower-contract.ts#isFlowerCropId` accepts only `cut_flowers`/`sunflower_flowers`; `sunflower` stays a pound-denominated oilseed | source-verified |
| Specialty oil programme resolves | Present | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` row `sunflower_oil`, approved SKU `seed-sunflower` (exists at `catalog/data/products/seed.json:102`), own premium and documents | source-verified |
| Discovery through `get_crop_guide` | Live | `src/farmbench/tools/registry/observability.ts#getCropGuide` publishes catalog window, GDD target, stage list, `stageAliasMap` (`pod fill -> grain_fill` for sunflower), `oilseedPollination` prose and `specialtyCropEconomicsBand` economics | source-verified |
| Discovery through `get_field_status` | Live | `getFieldStatus` entry (order 1.5, phase `*`) publishes stage, GDD, population, predicted flowering, pollination block at flowering and rotation pressure | source-verified |

## Trace

- Tool: `get_crop_guide` (`observe`, phase `*`) -> `getCropGuide.invoke` -> `findCropDefinition` + `specialtyCropEconomicsBand`; read-only, no state mutation.
- Tool: `get_field_status` (`observe`, phase `*`) -> `getFieldStatus.invoke` -> field rows + `derivedForField`; read-only.
- Registration: both entries live in `observabilityToolEntries` (`src/farmbench/tools/registry/observability.ts:2912`); `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on a duplicate, so each has exactly one registry entry.
- Settlement identity: `src/farmbench/engine/markets.ts#marketPriceUnit('sunflower') = 'lb'`; `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel('sunflower')` = midpoint of the 28-32 lb/bu catalog band = 30 lb/bu, the one lb<->bu authority.

## Notes

- Catalog variety JSON (`catalog/data/varieties/varieties.json`) has no oilseed `sunflower` rows; engine maturity rows (`sunflower-early-1100gdd`, `sunflower-full-1250gdd`) exist in `src/farmbench/engine/varieties.ts#VARIETIES`. Variety choice is optional, so this is a catalog-completeness note, not a blocking defect.
- The 22,000 seeds/ac rate is a count-form rate, so no lb/ac seed-count conversion is needed for sunflower at planting; the seed-count row (6,000 seeds/lb) exists only for conversion of other rate forms.
