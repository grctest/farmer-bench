# Stage 1 - Identity, catalog and discovery

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Catalog id `potato`, display name `Potatoes`, GDD 7.2/29 C with 1,350 C-days and no vernalization, window
Mar 25-May 5 (optimum Apr 5-25), harvest Aug 15-Oct 15, 550 cwt/ac ceiling, 1,200¢/cwt contract estimate and
200 lb/ac N reference. `root_crop`/`row_crop` flags, `CONTRACT_GATED_CROPS` and `SPECIALTY_CROP_IDS`
membership must be live prerequisites; final planting day 140 published; tuber profile 75-80% water,
4-10 C / 90-95% RH, 7-14 day holding and a 10-14 day cure; 2,200 lb/ac seed pieces and 3,733 seed pieces/ha
with a null final stand.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog id and name | `catalog/data/crops/potato.json`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | source-verified |
| GDD, windows, ceiling, price, N reference | `potato.json` | source-verified |
| Seed rate and stand | `potato.json` (`2200 lb/ac`, `typical_final_stand_fraction: null`, `fs25_reference_seed_rate 3733 seed_pieces/ha`); `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (8 seeds/lb -> 17,600 planted; band 8,000-40,000) | source-verified |
| `root_crop` is live | `src/farmbench/tools/registry/storage.ts#store_root_crop` requires a root profile and the flag; `isRootWeightLot` gates root sale paths | source-verified |
| `row_crop` identity | catalog flag; used in guide/identity reads | source-verified |
| Contract gate membership | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `potato`; `#CONTRACT_SALE_STRICT_CROPS` includes `potato` | source-verified |
| Specialty membership | `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS` includes `potato`; `#isSpecialtyCrop` consumed by `get_crop_guide` | source-verified |
| Final planting day 140 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.potato` = 140, `#FINAL_PLANTING_DAYS`, `#finalPlantingDayForCrop` | source-verified |
| Tuber profile | `catalog/data/grain-handling.json` potato (`handling_class: root`, 75-80 typical/ideal, 4-10 C, 90-95% RH, 168-336 h holding, notes on curing) | source-verified |
| Discovery | `src/farmbench/tools/registry/observability.ts#getCropGuide` (potato stage alias note "tuber initiation/bulking = vegetative/grain_fill; vine kill = mature"), `#getFieldStatus` | source-verified |
| Pollination | `potato.json` `pollination_effect: null`; no potato row in `src/farmbench/engine/bees.ts#CROP_POLLINATION` | source-verified (POT-08) |

## End-to-end trace

- **Public tool/action:** `get_crop_guide`, `get_field_status` (observe, phase `*`).
- **Schema/registration/availability:** `observabilityToolEntries`.
- **Handler:** `getCropGuide` -> `findCropDefinition`; `getFieldStatus` -> field reads.
- **Engine mutation / scheduler / Night:** none (read-only).
- **Observation/alert:** window, stages, moisture/temperature bands, specialty flag, blight and cure readouts.
- **Ledger/NAV settlement:** none.

## Discrepancies

- **POT-08 (Low):** documented `pollination_dependent` identity is absent; tuber yield is vegetative, so this is documentation drift.
- Seed rate loads at 2,200 lb/ac x 8 seeds/lb = 17,600 planted pieces/ac with a null final stand, matching the catalog.
