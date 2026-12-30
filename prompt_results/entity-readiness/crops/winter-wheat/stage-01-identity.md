# Stage 1 — Identity, catalog and discovery

## What the source does

- **Catalog row**: `src/farmbench/catalog/data/crops/winter_wheat.json` — id
  `winter_wheat`, name `Winter wheat`; GDD `{ base_c: 0, upper_c: 25,
  to_maturity_c_days: 1650, basis: "season", vernalization_included: true }`;
  planting Aug 25 – Oct 5 (optimal Sep 1 – 20); seed `1,350,000 seeds/ac`, final
  stand fraction 0.85, FS25 reference 308 L/ha; harvest Jul 5 – 20 with
  **`year_offset: 1`**; yield ceiling 80 bu/ac; spot reference 600¢/bu; flags
  `stubble_crop`, `storage_sensitive`, `straw_yielding`; N reference 90 lb/ac.
- **Loader**: `src/farmbench/catalog/crops.ts#loadCropCatalog` reads every
  `data/crops/*.json`, enforces filename↔id, runs `parseCropCatalog`
  (canonical GDD units, date windows, seed-population acceptance, storage-flag
  mirror). `findCropDefinition` guards with `isCatalogCropId`.
- **Id registration**: `src/farmbench/catalog/schemas.ts#CROP_IDS` includes
  `'winter_wheat'` (line 48).
- **Seed population**: `catalog/seed-populations.ts#seedPopulationForCrop` uses
  the count-form rate 1,350,000 seeds/ac; acceptance band 800k–2.2M planted;
  seed count 14,000 seeds/lb; pure `seedRateSeedsPerAcre` bridges lb/bu.
- **Uniqueness**: `vernalization_included` is `true` in `winter_wheat.json` only
  (every other crop file sets `false`); GDD 1,650 °C-days is its own value.
- **Discovery**: `get_crop_guide` (`tools/registry/observability.ts`) publishes
  gdd, planting/optimal windows, finalPlantingDay, harvestWindow,
  `harvestWindowRunDays`, `yearOffset: 1`, `requiresMultiYear`, `harvestHorizon`,
  flags, nitrogen reference, handling profile, varieties and base price.
- **Straw byproduct**: `crop-completion-harvest.ts` mints
  `L-<order>-STRAW` (`productId: 'straw-bedding'`, kg, valued at 12¢/kg) when
  `crop.flags.includes('straw_yielding')`; `STRAW_HARVEST_RECOVERY_FRACTION`
  removes the recovered portion from field residue so a later `bale_straw`
  cannot double-recover. Sold through `sell_product` at catalog price
  (`products/bedding.json`), with `STRAW_INCOME_POST_KEY` preventing double posting.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Catalog loads with 1.65k GDD, vernalization, 1.35M seed, 80 bu ceiling, flags | `catalog/data/crops/winter_wheat.json`, `catalog/crops.ts#loadCropCatalog` | source-verified |
| `CROP_IDS` contains `winter_wheat` | `catalog/schemas.ts#CROP_IDS` | source-verified |
| Seed population resolves to 1.35M/ac, accepted | `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Only crop with `vernalization_included: true` | all `catalog/data/crops/*.json` | source-verified |
| `year_offset: 1` discoverable in guide/status | `tools/registry/observability.ts` (`harvestWindowRunDays`, `yearOffset`, `harvestHorizon`) | source-verified |
| Straw is a distinct sellable lot | `crop-completion-harvest.ts` (`recoveredStrawKg`, `strawLot`), `products/bedding.json` | source-verified |
| Window end omits the offset in `harvestWindow` | `observability.ts` ~1979, `observe-views.ts` ~5197 | source-verified (WW-03) |

## Findings

- **WW-03 (High)**: `harvestWindow` published on the crop guide and field
  observation holds raw calendar month/day without the year offset.
- **WW-01 (Critical)**: `year_offset = 1` puts the harvest at absolute days
  551–566, unreachable in a 365-day horizon (see findings).

## Regression scenarios

- Positive: `get_crop_guide('winter_wheat')` returns gdd 1650, `yearOffset: 1`,
  `requiresMultiYear: true`, flags containing `straw_yielding`.
- Negative: `seedPopulationForCrop` rejects a 1,000,000 seed/acre rate below the
  800k band (and a 1.35M rate is accepted).

