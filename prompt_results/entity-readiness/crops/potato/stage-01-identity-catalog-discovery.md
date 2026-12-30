# Stage 01 — Identity, catalog and discovery

**Verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `potato` is a canonical `CROP_IDS` member and is resolvable by `findCropDefinition` after `loadCropCatalog` loads `catalog/data/crops/potato.json` | `src/farmbench/catalog/schemas.ts#CROP_IDS:44`; `src/farmbench/catalog/crops.ts#loadCropCatalog:19`; `src/farmbench/catalog/crops.ts#findCropDefinition:236` | source-verified |
| Exposed | Display name `Potatoes`; GDD `base_c 7.2`, `upper_c 29`, `to_maturity_c_days 1350`, `vernalization_included:false`; flags `root_crop`,`row_crop`; harvest `date_range` Aug 15–Oct 15; `yield_ceiling 550 cwt/ac`; `base_price 1200 cwt contract_estimate`; `nitrogen_reference_lb_ac 200`; `water_sensitivity_peak: tuber bulking` | `src/farmbench/catalog/data/crops/potato.json` | source-verified |
| Exposed | `get_crop_guide` publishes `plantingWindow`, `optimalWindow`, `finalPlantingDay` (140), `harvestWindow`, `basePrice`, `rootCrop`, `handle` (via `handlingProfile`), `specialtyCrop`, contract note and `specialtyProgrammes` (`ware_potato` matched by id substring); `get_field_status` publishes stage/GDD/cure forecast and the `cropGuide` slice | `src/farmbench/tools/registry/observability.ts#getCropGuide` (around 1824/1971); `src/farmbench/engine/observe-views.ts#buildFieldStatus` (cureForecast ~5351) | source-verified |
| Reachable | Country membership is live: `SPECIALTY_CROP_IDS` includes `potato` and `isSpecialtyCrop` reads it; `CONTRACT_GATED_CROPS` is `CONTRACT_DISCOUNTED_CROPS` and contains `potato` | `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS:219`; `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS:1067` | source-verified |
| Reachable | Seed load: `seedRateSeedsPerAcre` converts 2,200 lb/ac with `seedCountRow('potato', 8)` (8 seed pieces/lb ⇒ 17,600 seeds/ac, inside the 8,000–40,000 band); `typical_final_stand_fraction` is null ⇒ no yield haircut | `src/farmbench/catalog/seed-populations.ts:79,142`; `src/farmbench/catalog/data/crops/potato.json` | source-verified |
| Reachable | `ware_potato` specialty programme terms exist with `unit:'cwt'`, 25¢/cwt premium, cleanout/off-type/cure-log/grade-certificate documents and US No. 1-only premium gate | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:680`; programme at ~960 | source-verified |
| Effective | `row_crop` is a validated schema literal but has no engine decision caller for potato; `root_crop` gates `store_root_crop` (`profile.handling_class === 'root'` AND root flag) and root harvest scoping | `src/farmbench/catalog/schemas.ts:275`; `src/farmbench/tools/registry/storage.ts#store_root_crop` (~3100); `src/farmbench/engine/scheduler/machine-capability.ts#rootCrop:1040` | source-verified |
| Observable | `get_crop_guide` publishes planting/optimal/harvest windows, final planting day 140 and the 7.2 °C basis via `PLANTING_SLOPES` | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS:967`; `#PLANTING_SLOPES:100` | source-verified |
| Persisted | Harvest portion is the catalog row itself (immutable); provenance is `estimate`/`low` for gdd, seeding, economics, nitrogen and calendar | `src/farmbench/catalog/data/crops/potato.json` | source-verified |

## Trace notes

- The tuber profile is present in `grain-handling.json`: 75–80% harvest and ideal water, 4–10 °C storage, 90–95% RH, 168–336 h short-term holding, handling class `root`, `moisture_kind: "tuber water content"`.
- `rootHoldingDays('potato')` resolves `short_term_holding_hours` (168–336) to **11 days** (`round((168+336)/48)`, clamped 10–30), consistent with the 7–14 day holding window.
- **Cure spec drift:** the catalog says "Cure wounds at 10-15 C and 95% RH for 10-14 days" while the prompt specifies a 13–16 °C cure. No structured `cureTemperatureC` field exists. See F-02 and F-07.
- The prompt's expected `pollination_dependent` identity is absent: `src/farmbench/engine/pollination-crops.ts` lists `potato` in the "no pollination requirement" set. This is consistent, not a defect (recorded as informational).

## Relevant findings

- F-02 (High): 13–16 °C cure is punished by the only cellar-temperature penalty.
- F-07 (Low): catalog cure 10–15 °C vs prompt 13–16 °C; no structured cure band.
