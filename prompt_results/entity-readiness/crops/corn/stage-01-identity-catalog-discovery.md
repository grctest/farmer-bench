# Stage 1 - Identity, catalog and discovery

## Verdict

**Fully functional.** `corn` and `corn_early` are distinct catalog crops, the four seed varieties are distinct records, and `ip_corn` resolves to an approved seed SKU with real isolation/off-type gates.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `corn` is in `CROP_IDS`; `get_crop_guide` and `get_field_status` publish windows/stages/forecast | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | source-verified |
| Catalog identity | `id: corn`, name `Corn (field)`, GDD base 10 / upper 30 / 1,425 C-days, planting Apr 15-Jun 5 (optimum Apr 25-May 20), harvest Sep 20-Nov 10, 33,500 seeds/ac, 0.955 stand, 220 bu/ac ceiling, 460c/bu spot, 148 lb/ac N reference | `src/farmbench/catalog/data/crops/corn.json` | source-verified |
| Early hybrid | `corn_early` is a separate crop: 1,250 GDD, earlier planting/harvest windows | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Varieties | `corn-95rm` (95 d, 1,250 GDD), `corn-105rm` (105 d, 1,400), `corn-115rm` (115 d, 1,550), `corn_early_95rm` (92 d, 1,150) - each a distinct record | `src/farmbench/engine/varieties.ts#VARIETIES`, `#varietiesForCrop` | source-verified |
| Variety consequence | The chosen variety's GDD target is carried on the plant order and clamped into the stand's `gddTarget`; cold tolerance moves the germination temperature floor; yield-potential factor reaches harvest | `src/farmbench/tools/registry-work-order-planting.ts` (`varietyGddTarget`), `src/farmbench/engine/crop-completion.ts#clampVarietyGddTarget`, `#resolveVarietyTraits` | source-verified |
| Seed SKU | Ordering a variety rewrites the seed product id (`seed-corn::corn-95rm`) and price premium; seed populations are band-checked per crop | `src/farmbench/catalog/varieties.ts#seedProductIdForVariety`, `src/farmbench/catalog/seed-populations.ts#SEED_POPULATION_BANDS` | source-verified |
| Aliases | `SEED_BUSHEL_CROP.corn_early = 'corn'` (seed count) and `waterStressCropIdFor('corn_early') = 'corn'`; both are agronomically the corn species and do not collapse the crop identity | `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/yield.ts#waterStressCropIdFor` | source-verified |
| IP programme | `ip_corn` terms: approved SKU `seed-corn`, isolation record, cleanout log, 2% off-type sample, 50c/bu premium; a `corn_early` variety is blocked unless its off-type sample is inside tolerance | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#specialtyIdentityGates` | source-verified |
| Observable | Guide publishes planting/harvest windows, GDD basis, water peak, yield ceiling; variety ordering lists available varieties | `get_crop_guide`, inputs tool | source-verified |

## Trace

Identity is layered: the crop id (`corn`), the hybrid (`corn_early`), the variety SKU (`corn-95rm`) and the programme (`ip_corn`). None is an alias of another: `corn_early` has its own catalog row and windows, each variety has its own GDD target and price premium, and `ip_corn` filters by approved SKU plus off-type tolerance. The two deliberate cross-links (`corn_early` seed count and water-stress Ky) map to the corn species because those agronomic properties are shared; they do not merge the crop records.

## Findings

None specific to this stage.
