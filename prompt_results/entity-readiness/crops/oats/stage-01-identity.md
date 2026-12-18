# Stage 1 — Identity, catalog and discovery (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. All claims source-verified; dispatcher behaviour not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_crop_guide` and `get_field_status` each registered exactly once, phase `'*'`, domain `observe`, provider-visible. | `tools/registry/observability.ts#getCropGuide` (order 7.5), `#getFieldStatus` (order 1.5); `tools/registry.ts#TOOL_BY_NAME` duplicate throw | source-verified |
| Reachable | `oats` is in the closed 17-id union; catalog bundle validation accepts the row. | `catalog/schemas.ts#CROP_IDS` (line 49), `#CropIdSchema`; `catalog/loader.ts#buildCatalogBundle` | source-verified |
| Executed | `loadCropCatalog` loads `crops/oats.json`; `findCropDefinition` resolves id `oats`; guide derives stages/windows from the catalog row. | `catalog/crops.ts#loadCropCatalog/#findCropDefinition`; `observability.ts#getCropGuide` `catalogDetail` | source-verified |
| Effective | 2.5 bu/ac seed converts at the **oats** 32 lb/bu, not 56/60: 2.5 × 32 × 15,500 = 1,240,000 planted seeds/ac, 0.85 final stand = 1,054,000/ac (band 0.5–1.8 M accepted). | `core/units.ts#BUSHEL_WEIGHT_POUNDS.oats=32`; `catalog/seed-populations.ts#SEED_BUSHEL_CROP.oats`, `#seedCountMetadataFor('oats')=15_500`, `#seedRateSeedsPerAcre`, `#seedPopulationForCrop` | source-verified |
| Effective | GDD 4.4/29/1100, `vernalization_included:false`, 90 bu/ac ceiling, 400¢/bu reference, 60 lb/ac N, 340 L/ha. | `catalog/data/crops/oats.json`; `catalog/data/grain-handling.json` (32 lb/bu) | source-verified |
| Effective | Flags `stubble_crop`, `storage_sensitive`, `straw_yielding` live: straw lot minted, mulch bonus, storage-spoilage multiplier. | `crop-completion-harvest.ts#applyHarvestCompletion` (1619–1634, 574–584); `timing-curves.ts#MULCH_BONUS_CROPS` (1144); `drying.ts#isStorageSensitiveCrop` | source-verified |
| Effective | Nurse-crop companion discoverable and persisted: `INTERCROP_PROFILES.oats_nurse` (2,200¢/ac, 0.9 competition, 20 kg/ha N, 1,800 kg/ha forage), exposed by `plant_intercrop`. | `engine/intercropping.ts#INTERCROP_PROFILES.oats_nurse`, `#plantIntercrop`; `tools/registry/intercropping.ts` entry | source-verified |
| Observable | Guide publishes window, optimum, final day, stages (from 1,100 GDD), varieties, specialty programmes, handling profile and flags. | `observability.ts#getCropGuide` ~1758–1830; `varieties.ts#varietiesForCrop('oats')` → `oats-1100gdd`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `food_grade_oats` | source-verified |
| Settled | Catalog base price feeds live market state at 400¢/bu (code 350¢ fallback only for no-catalog paths). | `scenario.ts` 643–650 `marketBasePrices`; `markets.ts#createMarketState` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| id/name `oats`/`Oats` | source-verified | `crops/oats.json` |
| 2.5 bu/ac, 32 lb/bu seed weight | source-verified | `oats.json`, `units.ts`, `seed-populations.ts` |
| 1,100 GDD @ 4.4 °C base, no vernalization | source-verified | `oats.json`, `phenology.ts#stageForStandGdd` |
| 90 bu/ac ceiling, 400¢/bu, 60 lb/ac N | source-verified | `oats.json`, `scenario.ts` |
| straw/stubble/storage flags effective | source-verified | `crop-completion-harvest.ts`, `drying.ts`, `timing-curves.ts` |
| nurse-crop role real | source-verified | `intercropping.ts#INTERCROP_PROFILES.oats_nurse` |

## Notes

- `get_crop_guide` does **not** publish per-field catalog confidence (see finding OA-07).
- No duplicate tool registration; no placeholder/shadow entry for oats discovery.
