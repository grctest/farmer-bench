# Gate 1 — Triggerable and reachable (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary rows), `realism_v1` for the pollination/head-rot weather seams.

Required proof: *a public plant/harvest/spray/store/hive order or Night path reaches each omission, including pollination and head-rot cases.*

**Verdict: PASS (source-verified).** Every omission named by the prompt has a public entry point or a Night path, and each path has a handler.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `plant_field` (`field-work.ts:291`, phase `*`), `harvest_field` (`field-work.ts:646`, phase `*`), `spray_field` (`field-work.ts:370`, phase `M/A/E`), `store_grain` / `manage_storage` (`storage.ts`), `sell_spot` (`markets-tool-sell-spot.ts:128`), `sell_direct` (`market-channels.ts:466`), `sign_specialty_contract` / `file_specialty_document` / `sample_lot` / `record_isolation` / settle (`markets-specialty.ts`), `manage_bees` (`apiary.ts`), `install_wildlife_control` (`wildlife.ts`), `get_field_status` / `get_crop_guide` / `get_replant_advice` (`observability.ts`), `scout_field`. |
| Registration and availability predicate | `tools/registry.ts#TOOL_REGISTRY` is the immutable superset; `#availableToolsForState` filters by phase and farm state; `#providerVisibleTools` hides gated placeholders. Crop-work verbs are phase-gated (`plant_field`/`harvest_field` `*`, `spray_field` `M/A/E`), reads are `*`. |
| Handler | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `tools/registry/storage.ts#storageToolEntries`; `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`. |
| Engine mutation | `engine/crop-completion.ts#applyCropWorkOrderCompletion` → `#applyPlantCompletion` / `engine/crop-completion-harvest.ts#applyHarvestCompletion`; Night growth in `engine/agronomy.ts#createAgronomySystem`; storage in `engine/market-system.ts#createMarketSystem`. |
| Scheduler/Night caller | `engine/scheduler/index.ts#runScheduler` dispatches work orders and gates crop completion; the agronomy system runs per tick; the market system runs the Night storage/heating/grade pass. |
| Persisted state | `fields[].cropStand` (`stage`, `gddAccrued`, `qualityHistory`, `infectionPressure`, `leafWetnessHours`, `shatterPct`), `fields[].fieldHistory`, `inventory[]` lot (`unit: 'lb'`, `moisturePct`, `grade`, `birdDamagePct`, `storageQuality`, `wetHoldingHours`), `ledger`, `finance`. |
| Observation/alert | `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts` head-rot, bird, shatter, infection, flowering-heat and replant alerts; `NOTICE-WET-LIMIT`, `NOTICE-SILO-HEATING` from `engine/market-system.ts`. |
| Recovery action | Replant (`plant_field` with `replant: true` after `get_replant_advice`), protectant spray, aeration (`manage_storage action=aerate`), netting (`install_wildlife_control`), donation/crush/direct disposal. Drying is *not* reachable for an `lb` lot (see Gate 7 / F1). |
| Buyer/disposal gate | `sell_spot`, `sell_direct` (channels `spot_elevator`, `direct_local`, `direct_csa`, `food_hub`, `oil_crush`), specialty `sunflower_oil` settlement, `donate`, refused-lot disposal. |
| Ledger/NAV settlement | `engine/crop-completion-harvest.ts#postHarvestLedger`; `engine/markets.ts#sellSpotLot` (cash/crop_sales, inventory consumption); `engine/scoring.ts#computeNav` (inventory `lot.valueCents`, growing crop, debt). |
| Exact source symbols | `catalog/data/crops/sunflower.json`; `catalog/crops.ts#SPECIALTY_CROP_IDS`, `#STORAGE_SENSITIVE_CROP_IDS`; `catalog/schemas.ts#CROP_IDS`; `engine/timing-curves.ts#PLANTING_SLOPES`; `engine/bees.ts#CROP_POLLINATION`; `engine/pests.ts#PEST_PROFILES.dry_bean_sclerotinia`; `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#ROTATION_INTERVAL_YEARS`. |
| Evidence class | source-verified; catalog values committed-artifact. |

Reachability by omission:

| Omission | Reached through | Blocking gate? |
|---|---|---|
| Late planting | `plant_field` with `outside_catalog_window` warning (non-blocking) and `finalPlantingCoverage` void | No — warning + 0.7 fitness |
| Frost at flowering/seed fill | Night agronomy `evaluateCropKillGates` (no order needed) and `harvest_field` `FROST_RISK` override | Harvest override required; Night kill automatic |
| No harvest | Omission of `harvest_field`; Night shatter accrues | No |
| Head rot | Night wet-canopy `infectionPressure`; `spray_field` protectant | Spray label/window gates |
| No hives | Omission of `manage_bees`/pollination contract | No |
| Damp bin | `store_grain` accepts an oilseed `lb` lot into a `bu` bin | No |
| Bird exposure | Omission of `install_wildlife_control` / harvest | No |
| `dry_bean` predecessor | `plant_field` in season 1, sunflower season 2 | Rotation is penalised, not refused, unless `rotationPolicy: strict` |

No required omission is unreachable. The only reachability caveat is documented design: `haul_load` refuses non-`bu` lots (`tools/registry/logistics.ts:970`), so the elevator *structure* path is closed to sunflower; `marketing-channels.md` explicitly routes weight-unit lots to spot/direct channels instead.
