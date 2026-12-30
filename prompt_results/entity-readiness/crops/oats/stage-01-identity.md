# Stage 01 — Identity, catalog and discovery

## Scope checked

`oats` is the catalog id and `Oats` the display name; seed rate is 2.5 bu/ac
(converted through the 32 lb/bu berth weight, not a row-crop or 60 lb/bu default);
flags are `stubble_crop`, `storage_sensitive` and `straw_yielding`; GDD basis is
4.4 / 29 / 1,100 with no vernalization; yield ceiling 90 bu/ac; base price 400¢/bu;
reference N 60 lb/ac; nurse crop option is discoverable.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Catalog identity | `get_crop_guide` | read-only, phase `*` | reads loaded catalog | `catalog.crops.crops[]` | returns window, stages, GDD, harvest window | `catalog/crops.ts#loadCropCatalog`, `catalog/schemas.ts#CROP_IDS`, `observability.ts#get_crop_guide` | source-verified | Pass |
| Seed conversion | planting work order | `plant_field` / `plant_field` work order | `seedRateSeedsPerAcre`, `seedPopulationForCrop` | `workOrders[].effectData.seedUnits`; seed lot consumption | `populationWarning`, order data | `catalog/seed-populations.ts#seedPopulationForCrop`, `core/units.ts#BUSHEL_WEIGHT_POUNDS` | source-verified | Pass — 2.5 bu × 32 lb × 15,500 = 1,240,000 seeds/ac; 0.85 final stand accepted |
| Flags | planting/harvest/storage | catalog flag read | `stubble_crop`, `storage_sensitive`, `straw_yielding` consumed in harvest/Night | straw lot; spoilage multiplier | `get_crop_guide` flags | `catalog/data/crops/oats.json`, `catalog/crops.ts#isStorageSensitiveCrop` | source-verified | Pass |
| GDD identity | stand creation | `plant_field` completion | `createCropStand` takes `base_c` 4.4, `upper_c` 29, `to_maturity_c_days` 1100 | `cropStand.gddTarget`, base/upper | `get_field_status` stand GDD | `engine/phenology.ts#createCropStand`, `crop-completion.ts:1118` | source-verified | Pass |
| Variety | planting | `varietiesForCrop('oats')` | resolves `oats-1100gdd` | stand `varietyId` | variety readouts | `engine/varieties.ts#VARIETIES` | source-verified | Pass |
| Nurse-crop discovery | `plant_intercrop` | `oats_nurse` in `INTERCROP_PROFILES` | `plantIntercrop` charges seed cost, persists `field.intercrop`, adds forage | `field.intercrop`, `field.forageKgHa` | `intercropFactor` / alerts | `engine/intercropping.ts#INTERCROP_PROFILES` (`oats_nurse`), `plant_intercrop` | source-verified | Pass — optional, not assumed |

## End-to-end trace

1. **Exposed** — one entry per tool; `TOOL_REGISTRY` refuses duplicate names
   (`tools/registry.ts:950`). `get_crop_guide` reads the loaded catalog through
   `findCropDefinition`, which is gated by `CROP_IDS` (`catalog/crops.ts:236`).
2. **Reachable** — `get_crop_guide` is read-only and phase-free; `plant_field` is a
   field-work tool available in the planting phases.
3. **Executed** — `plant_field` validates seed units against the population band and
   creates the stand on completion, using catalog GDD base/upper/target.
4. **Effective** — the seed rate conversion uses `BUSHEL_WEIGHT_POUNDS.oats = 32`
   (`core/units.ts:34`); `SEED_BUSHEL_CROP.oats = 'oats'` prevents a default bushel
   weight; the stand carries the real GDD target and flags.
5. **Observable** — `get_crop_guide` publishes the planting/harvest windows, stages and
   GDD targets; `get_field_status` publishes the stand; `plant_intercrop` describes the
   `oats_nurse` companion.
6. **Settled/durable** — `cropStand` and `field.intercrop` are part of FarmState and
   survive ticks and the year boundary.
7. **Repeatable** — the catalog row and intertemporal flags re-resolve every season.

## Assessment

Source-verified pass. One documentation artifact: `advanceStandDayWithClimate` is
test-only (F-08) and `weatherYearFor` has no production caller (F-07); neither blocks
the oats identity loop.
