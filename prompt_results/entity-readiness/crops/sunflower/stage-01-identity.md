# Stage 1 — Identity, catalog and discovery

## Verdict: Fully functional (source-verified)

Every catalog, schema, seed-population, variety, discovery and specialty-programme
anchor resolves in current source and is reachable through a provider-visible tool.
No runtime probe was executed; all claims below are `source-verified`.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Catalog identity | `get_crop_guide`, `get_field_status` | `loadCropCatalog` → `findCropDefinition` | session catalog load | `catalog/data/crops/sunflower.json` | guide `catalog` block | — | `catalog/crops.ts#loadCropCatalog`, `catalog/schemas.ts#CROP_IDS` | source-verified |
| Seed population | `get_crop_guide` `catalog.seedRates` | `seedPopulationForCrop` | planting work-order validation | 22,000 seeds/ac planted; 19,800 final stand | catalogue `typicalFinalStandFraction` 0.9 | yield ceiling × final stand | `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Varieties | `get_crop_guide` `catalog.varieties` | `varietiesForCrop` / `resolveVarietyTraits` | plant completion | `sunflower-early-1100gdd`, `sunflower-full-1250gdd` | guide variety list | `varietyYieldFactor`, `gddTarget` clamp | `engine/varieties.ts#VARIETIES` | source-verified |
| GDD basis | `get_crop_guide` `catalog.gdd` | `createCropStand` reads base/upper/target | `agronomy` tick | `gdd.base_c 6.7`, `upper_c 38`, `to_maturity_c_days 1200` | stages from `STAGE_GDD_FRACTIONS` | harvest maturity gate | `engine/phenology.ts#createCropStand`, `engine/phenology.ts#stageForGdd` | source-verified |
| Units | `get_crop_guide` `basePriceUnit`/`yieldCeiling` | `harvestToInventory` stores lot in `lb` | harvest completion | `unit: 'lb'`, 25¢/lb, 2,200 lb/ac | lot `moisturePct`, `testWeight` | `settledLotPriceCents` lb × cents | `engine/harvest.ts#harvestToInventory`, `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Pollination flag | `get_crop_guide` bulletin + `catalog.pollinationEffect` | `pollinationSensitivityForEffect` / `pollinationSensitivity` | flowering tick + harvest | `pollination_effect: fs25_boosted`, sensitivity 0.5 | `pollination` block when flowering | harvest pollination factor | `engine/pollination-crops.ts#CROP_POLLINATION`, `engine/bees.ts#pollinationFactor` | source-verified |
| Specialty programme | `get_crop_guide` `catalog.specialtyProgrammes` | `SPECIALTY_PROGRAMME_TERMS` | `sign_specialty_contract` / settlement | programme `sunflower_oil`, SKU `seed-sunflower`, 120¢/bu | guide premium | specialty settlement | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified |

## End-to-end trace

- **Exposed.** `CROP_IDS` is a closed 17-id union that contains `sunflower`
  (`catalog/schemas.ts`, line 51). `loadCropCatalog` reads
  `catalog/data/crops/sunflower.json`; `findCropDefinition` resolves it for
  `get_crop_guide`. `get_crop_guide` is registered in
  `tools/registry/observability.ts` with `domain: 'observe'`, `phase: '*'`.
- **Catalog facts.** The JSON row carries `gdd {base_c: 6.7, upper_c: 38,
  to_maturity_c_days: 1200, basis: 'season', vernalization_included: false}`,
  planting window May 1–Jun 15, optimal May 10–30, `22000 seeds/ac`,
  `typical_final_stand_fraction: 0.9`, `fs25_reference_seed_rate: 143 L/ha`,
  harvest window Oct 1–Nov 10, `yield_ceiling: 2200 lb/ac`,
  `base_price: 25 cents/lb`, `nitrogen_reference_lb_ac: 50`,
  `pollination_effect: 'fs25_boosted'`, and flags `row_crop`,
  `stubble_crop`, `pollination_dependent`, `storage_sensitive`.
- **Units.** The yield unit is derived from `yield_ceiling.unit.split('/')[0]`
  in `applyPlantCompletion` and persisted on the stand (`yieldUnit: 'lb'`);
  `harvestToInventory` writes `unit` into the lot, and every price quote for
  `sunflower` resolves to `lb` through `markets.ts#MARKET_PRICE_UNITS` and
  `marketPriceUnit`. There is no 56/60 lb/bu bushel mix on the price path;
  the oilseed weight basis is 30 lb/bu midpoint of the 28–32 band used only
  for genuine bushel math (drying, dockage, capacity).
- **Seed population.** `seedPopulationForCrop` returns
  `plantedSeedsPerAcre = 22000`, `finalStandSeedsPerAcre = 19800`, `accepted`
  against the 12,000–40,000 planted band. `applyPlantCompletion` now prices
  the `0.9` stand fraction into yield (`yieldPopulationFactor`) — the earlier
  "canola-only" caveat is resolved in the current tree.
- **Varieties.** `VARIETIES` lists `sunflower-early-1100gdd` and
  `sunflower-full-1250gdd`; `varietiesForCrop('sunflower')` returns both and
  the planting path clamps a chosen variety target to the catalog GDD.
- **Discovery.** `get_crop_guide` publishes the planting/harvest windows,
  final planting day (165), stage fractions (from `STAGE_GDD_FRACTIONS`),
  `typicalFinalStandFraction`, `fs25ReferenceSeedRate`, `pollinationEffect`
  (`fs25_boosted`), `nitrogenReferenceLbAc` (50), flags, varieties, the
  handling profile, and `specialtyProgrammes` (`sunflower_oil`, 120¢/bu).
  `get_field_status` also publishes `harvestWindowRunDays`, `yieldCeiling`
  and (for growing crops) `predictedFloweringDay` / `floweringProjection`.
- **Specialty programme.** `SPECIALTY_PROGRAMME_TERMS` has a dedicated
  `sunflower_oil` row: approved SKU `seed-sunflower`, documents
  `approved_seed_sku, isolation_record, cleanout_log, off_type_sample,
  oil_spec`, stewardship audit required, 120¢/bu premium, delivery day, and
  obligations naming the 40% oil / 2% FFA ceiling. The programme is not
  listed for other crops in `get_crop_guide` because the discovery filter
  matches `programmeId.includes(cropId)`.

## Findings (this stage)

- F-01 (High): `sunflower_oil` oil/FFA thresholds are prose only — see
  [findings-and-fixes.md](findings-and-fixes.md).
- F-09 (Low): `sunflower_oil` lacks `allowedCropIds` — see
  [findings-and-fixes.md](findings-and-fixes.md).

## Stage conclusion

Identity, catalog, seed population, variety, unit and specialty-programme
discovery are complete and reachable. The only identity-stage defects are the
prose-only oil spec and the missing crop-scope guard on the programme.

