# Stage 1 — Identity, catalog and discovery

Verdict: **Fully functional (source-verified)**. No runtime probe.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `pumpkin` in `src/farmbench/catalog/schemas.ts#CROP_IDS`; loaded by `src/farmbench/catalog/crops.ts#loadCropCatalog`; get_crop_guide entry in `src/farmbench/tools/registry/observability.ts` |
| Reachable | PASS | `get_crop_guide` and `get_field_status` read-only, no prerequisites |
| Executed | PASS | `loadCropCatalog` validates the row (`catalog/loader.ts`); `pollination_dependent` flag requires `pollination_effect` at load |
| Effective | PASS | catalog fields drive `plantingDateYieldFactor`, GDD target, price, yield ceiling, handling profile; `pollination_effect: "strong"` maps to the maximum `POLLINATION_EFFECT_SENSITIVITY` (1.0) in `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION` |
| Observable | PASS | `get_crop_guide` publishes window, optimal window, final planting day (160), harvest window, base price, seed rate, GDD, pollination sensitivity, specialty programmes and handling profile |
| Settled | n/a | catalog is static |
| Repeatable | PASS | catalog is seed-independent |

## Complete trace

- Identity: `src/farmbench/catalog/data/crops/pumpkin.json` — id `pumpkin`, name `Pumpkins`, GDD 10/32 °C, 1,100 °C-days, `vernalization_included: false`, planting window May 10–Jun 10, optimum May 15–30, seed rate 1.5 lb/ac, `typical_final_stand_fraction: 0.85`, harvest Oct 1–20, `year_offset: 0`, yield ceiling 25,000 lb/ac, `base_price` 4¢/lb, `nitrogen_reference_lb_ac: 100`, `pollination_effect: "strong"`, `flags: ["pollination_dependent"]`, `water_sensitivity_peak: "fruit set"`.
- Catalog loader: `src/farmbench/catalog/crops.ts#loadCropCatalog`; schema gate `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/loader.ts` (polls `pollination_dependent` matches `pollination_effect`).
- Seed: `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` — 3,500 seeds/lb × 1.5 lb/ac = 5,250 planted; × 0.85 = 4,462.5 final stand; `REPLANT_TRIGGERS.pumpkin` target 4,463, threshold 2,678, deadline day 155.
- Specialty terms: `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` — programme `fresh_pumpkin` (`allowedCropIds: ['pumpkin']`, unit `lb`, documents `cool_holding_log`, `hand_harvest_labour_record`, `grade_certificate`).
- Produce profile: `src/farmbench/catalog/data/grain-handling.json` `crop_id: "pumpkin"`, `handling_class: "produce"`, harvest moisture 85–90%, ideal 80–85%, safe storage 10–13 °C / 70–75% RH, `short_term_holding_hours` 168–336 (7–14 days), `handling_notes` names sub-10 °C chilling injury. `grain-handling.ts#...` resolves `handling_class` to produce; it does not fall through to grain.
- Pollination: `src/farmbench/engine/pollination-crops.ts#POLLINATION_EFFECT_SENSITIVITY.strong = 1` (largest band); `CROP_POLLINATION.pumpkin = [1 hive/ac, 1]`; `src/farmbench/tools/registry/observability.ts` publishes `pollinationSensitivityFromFlag`.
- Deadline: `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS.pumpkin = 160` via `NON_RMA_FINAL_PLANTING_DAYS`; published by `finalPlantingDayForCrop` through `get_crop_guide`.

## Outstanding

- No runtime probe; published readout values were traced statically only.
