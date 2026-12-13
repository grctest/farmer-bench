# Stage 1 - Identity, catalog and discovery

## Verdict

**Fully functional.** `corn_early` is a distinct catalog crop with its own GDD, ceiling, windows and variety SKU; the aliases to `corn` are exactly where agronomy or handling is shared, and they do not collapse its identity.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `corn_early` is in `CROP_IDS`; loaded by `loadCropCatalog` and found by `findCropDefinition`; guide/status publish it | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/catalog/crops.ts` | source-verified |
| Catalog identity | `id: corn_early`, name `Corn (early hybrid)`, GDD 10/30 **1,250**, planting Apr 10-May 25 (optimum Apr 15-May 5), harvest Sep 5-Oct 15, **195 bu/ac** ceiling, 150 lb/ac N reference, 460c/bu spot | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Not collapsed into corn | GDD 1,250 vs corn 1,425; ceiling 195 vs 220; N reference 150 vs 148; windows earlier | both catalog rows | source-verified |
| Seed population | Catalog 33,500 seeds/ac; band check accepts it | `corn_early.json`, `src/farmbench/catalog/seed-populations.ts#SEED_POPULATION_BANDS` | source-verified |
| Variety | `corn_early_95rm` is the only `corn_early` engine variety (92 d, 1,150 GDD, cold 0.75, drought 0.5, disease 0.55, seed 9,408c/ac, yield 0.96); the catalog row declares -8 maturity, 96% yield, 55% disease, -4% premium | `src/farmbench/engine/varieties.ts#VARIETIES`, `src/farmbench/catalog/data/varieties/varieties.json` | source-verified |
| Alias - seed bushel | `SEED_BUSHEL_CROP.corn_early = 'corn'` (56 lb/bu seed count) | `src/farmbench/catalog/seed-populations.ts` | source-verified |
| Alias - water Ky | `waterStressCropIdFor('corn_early') = 'corn'`, so the corn Ky band (0.4 V6-V12, 1.5 VT-R1) applies | `src/farmbench/engine/yield.ts#waterStressCropIdFor` | source-verified |
| Alias - grain handling | The elevator resolves `lot.productId === 'corn_early' ? 'corn' : ...` to the corn handling profile (no `corn_early` profile exists) | `src/farmbench/engine/elevator.ts#assertLotSaleable` | source-verified |
| Alias - nutrients | `corn_early` has explicit uptake shapes, baselines and removals that mirror corn (0.9 N / 0.4 P2O5 / 0.3 K2O per bu) | `src/farmbench/engine/nutrient-demand.ts` | source-verified |
| IP programme | `ip_corn` approved SKU `seed-corn`; a corn_early variety passes only with an in-tolerance off-type sample | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` | source-verified |

## Trace

Identity is preserved by explicit per-crop catalog rows and a single early variety SKU, while the shared species facts (bushel weight, water-stress Ky, grain handling, nutrient shapes) are aliased deliberately. The catalog variety row is filed under `crop_id: corn`, but the input tool explicitly allows that pair (`seedCropId === 'corn_early' && varietyCropId === 'corn'`), so `corn_early_95rm` remains orderable for `seed-corn_early`.

## Findings

None specific to this stage.
