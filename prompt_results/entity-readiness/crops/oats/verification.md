# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was run. Every row is `source-verified`.

## Prompt-named source anchors

| Anchor | File | Symbol | Live caller / note |
|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | present | exported | called by `catalog/loader.ts#loadCatalogBundle` |
| `catalog/schemas.ts#CROP_IDS` | present | exported | `oats` included; drives `findCropDefinition` |
| `catalog/seed-populations.ts#seedPopulationForCrop` | present | exported | `oats` 2.5 bu/ac × 32 lb/bu × 15,500 seeds/lb = 1,240,000 planted; 0.85 final stand; accepted |
| `engine/varieties.ts#VARIETIES` | present | exported | `oats-1100gdd` row; `varietiesForCrop` called by planting |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | present | exported | `food_grade_oats` row; consumed by observability and market-specialty |
| `engine/phenology.ts#createCropStand` | present | exported | called from `crop-completion.ts#applyPlantCompletion` |
| `engine/phenology.ts#stageForGdd` | present | exported | called by `stageForStandGdd`/`advanceCropStandTick` |
| `engine/timing-curves.ts#PLANTING_SLOPES` | present | exported | `oats` optimalDay 100, 4 °C gate |
| `engine/timing-curves.ts#plantingDateYieldFactor` | present | exported | fallback path in `crop-completion.ts` |
| `engine/timing-curves.ts#soilTemperatureGate` | present | exported | used by crop-zones and seeding paths |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | present | exported | `oats: 120` |
| `engine/yield.ts#WATER_STRESS_KY` | present | exported | `small_grain` overall 1.0 / boot_anthesis 1.3 |
| `engine/yield.ts#waterStressFactor` | present | exported | advisory legacy calculator (documented); live path is `etDeficitYieldFactor` |
| `engine/yield.ts#nitrogenStressFactor` | present | exported | consumed by `crop-nutrients.ts` |
| `engine/timing-curves.ts#floweringHeatYieldFactor` | present | exported | called by `crop-kill-gates.ts` |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | present | exported | called from `agronomy.ts` per tick |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | present | exported | called by `nutrientDemandForGddInterval` |
| `engine/crop-quality.ts#rotationPathogenPressure` | present | exported | called by `refinedRotationQualityFactor` |
| `engine/harvest.ts#harvestToInventory` | present | exported | called from harvest completion/zone commit |
| `engine/harvest.ts#combineLossFromSettings` | present | exported | called by harvest completion and zone commit |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | present | exported | called from crop completion / observe-views |
| `engine/crop-quality.ts#grainGradeAfterDrying` | present | exported | used by storage dry path |
| `engine/drying.ts#safeStorageMoisture` | present | exported | used by `drying.ts` gate |
| `engine/drying.ts#estimateDrying` | present | exported | used by storage tool and Night path |
| `engine/drying.ts#mycotoxinRiskIndex` | present | exported | used by storage, bin-entry, sale readouts |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` | present | exported | used by `advanceStoredCropQuality` |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | present | exported | used by `grainNightShrinkLoss` |
| `engine/storage-logistics.ts#siloHeatingRisk` | present | exported | used by Night market-system and bins |
| `engine/storage-logistics.ts#advanceWetHoldingClocks` | present | exported | called by `market-system.ts` Night pass |
| `engine/market-sale-paths.ts#settledLotPriceCents` | present | exported | called by `markets.ts#spotQuoteForLot` and other outlets |
| `engine/elevator.ts#buildSettlementTicket` | present | exported | called by elevator settlement |
| `tools/registry.ts#exportToolSchemas` | present | exported | provider schema export; duplicate tool names refused |
| `engine/observe.ts#buildObservation` | present | exported | observation payload for field status |
| `engine/tick.ts#runTick` | present | exported | phase loop; invokes systems in order |
| `engine/ledger.ts#postLedgerEntry` | present | exported | every cash posting |
| `engine/scoring.ts#scoreFarmRun` | present | exported | terminal/opening NAV scoring |
| `engine/state/invariants.ts#assertStateInvariants` | present | exported | called from dispatcher, tick, persistence |
| `engine/agronomy.ts#waterStressKyDiagnostics` | present | exported | live in observe-alerts, observe-views, observability |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | present | exported | called by `etWaterQualityFactor` (same module) |
| `engine/weather.ts#cropCoefficient` | present | exported | called from `agronomy.ts` |
| `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | present | exported | read by `cropCoefficient` |
| `engine/weather.ts#dailyWeather` | present | exported | broad live caller set |
| `engine/weather.ts#weatherYearFor` | present | exported | zero production caller in `src/` (F-07) |
| `engine/phenology.ts#stageForStandGdd` | present | exported | called by `advanceCropStandTick` |
| `engine/phenology.ts#solarGddModifier` | present | exported | called in `phenology.ts` stand advance |
| `engine/phenology.ts#advanceCropStandTick` | present | exported | live per-day stand authority |
| `engine/phenology.ts#advanceStandDayWithClimate` | present | exported | test-only (F-08); replaces the prompt's live-path citation |

## Additional live paths checked in this pass

| Path | Result |
|---|---|
| `catalog/data/crops/oats.json` | `id: oats`, `name: Oats`, GDD 4.4/29/1100, Mar 20–Apr 25 window, optimum Apr 1–15, seed 2.5 bu/ac, stand 0.85, harvest Jul 5–25, ceiling 90 bu/ac, N ref 60 lb/ac, price 400¢/bu, flags `stubble_crop`, `storage_sensitive`, `straw_yielding` |
| `catalog/data/grain-handling.json` | oats profile: typical 14–18%, ideal 12.5–13%, drying gate 13%, severe gate 16%, safe 12–13%, test weight 32/32 lb/bu, limited-hull/high-mould note |
| `core/units.ts#BUSHEL_WEIGHT_POUNDS` | `oats: 32` (no 56/60 default leak) |
| `catalog/data/markets/markets.json` | oats in `spot_elevator` and `food_hub` only; not in `coop_contract`/`direct_csa` (F-04) |
| `catalog/data/products/seed.json` | `seed-oats` at 45¢/bu |
| `engine/intercropping.ts#INTERCROP_PROFILES` | `oats_nurse` companion profile with cost, competition and N credit |
| `engine/pests.ts#PEST_PROFILES` | no oats entry (F-03) |
| `engine/weather.ts#FROST_CROP_HARDINESS_C` | oats −5 °C |
| `engine/timing-curves.ts#MULCH_BONUS_CROPS` | includes `oats`, consumed at harvest `crop-completion.ts:1000` |
| `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` | oats shares `sorghum_small_grain`; interval 1 |
| `engine/crop-quality.ts#grainTestWeightBand` | published 32 lb/bu drives realized test weight, min 30, top floor 32 |
| `engine/crop-quality.ts#grainMoistureBandsForCrop` | oats grade ceiling 13%, safe max 13%, drying gate 13% |
| `engine/drying.ts#mycotoxinCoefficientForProfile` | oats' low 32 TW + 12–13% safe band raises mould coefficient |
| `engine/specialty-contracts.ts#specialtyIdentityGates` | no moisture/test-weight gate for `food_grade_oats` (F-02) |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | 0.8; oats is in `CONTRACT_DISCOUNTED_CROPS` |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | `US No. 1` 0, `US No. 2` 0.02, `feed` 0.12, `sample` 0.15 |
| `engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS` | 180 days |
| `engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | 60 °C; only dry_bean overrides (F-09) |
| `engine/tools/registry-work-order-planting.ts` | cold seedbed warns, `COLD_SEEDBED_ZERO_YIELD` blocks only a frozen seedbed |
| `engine/tools/registry-work-order-harvest.ts` | harvest window gate called; exempts oats (F-01) |

## `lat.md/` references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `README.md` / `CHANGELOG.md` | yes |

## Summary

- Named anchors checked: 48; missing: 0; unexported: 0.
- Zero-production-caller exports: `weatherYearFor` (F-07); test-only helper:
  `advanceStandDayWithClimate` (F-08).
- Live-path assertions are `source-verified` only; runtime dispatcher behaviour was not
  re-probed.

## Post-implementation verification (2027-01-01)

Targeted checks run after the fixes; no full suite or long sweep was run.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-oats.test.ts tests/unit/entity-readiness/crops-oats-impl.test.ts` | 45 pass, 0 fail (32 existing + 13 new OAT-17..OAT-25) |
| `bun test tests/unit/engine/nutrient-demand.test.ts tests/unit/catalog/crops.test.ts` | 9 pass, 0 fail |
| `bun test tests/byproduct-sale.test.ts tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 22 pass, 1 fail — pre-existing `ip_corn` harvest on crop-year day 265 now returned `OUTSIDE_HARVEST_WINDOW` (corn was already in the enforced list; unaffected by the oats change) |
| `bunx biome check <touched src + tests>` | only pre-existing warnings (`noUnusedVariables`/`noShadow`) and a pre-existing quote-style format diff at `markets.ts:866`; no new lint/format errors from the oats changes |
| `lat check` | see below — repo-wide pre-existing errors only; the oats/crop-operations addition introduces no new lat error |

### Finding-by-finding evidence

| Finding | Status | Evidence |
|---|---|---|
| F-01 harvest window | Implemented and verified | OAT-17 (`harvestWindowBlock` refuses day 126/148, allows day 130/147; refusal names `advance_one_day`) |
| F-02 food-grade oats gate | Implemented and verified | OAT-18 (15.8% → 32,000 c 0.8× fallback with reason; 12.5%/32 → 47,500 c premium) |
| F-03 oats disease profile | Implemented and verified | OAT-19 (`profileForCropState('oats', …, flowering)` = `fusarium_head_blight`; `CROP_SPRAY_WINDOWS.oats`) |
| F-04 coop/csa channels | Implemented and verified | OAT-20 (markets.json `crop_ids` contain `oats`) |
| F-05 uptake baseline | Implemented and verified | OAT-21 (90 bu/ac → scale 1.0; 45 bu/ac → 0.5) |
| F-06 straw outlet | Implemented and verified | OAT-22 (`sellStrawBeddingLot` + `sell_product` route post `other_income` once; replay refused) |
| F-07 weatherYearFor | Implemented and verified (already removed) | OAT-23 (export absent) |
| F-08 advanceStandDayWithClimate | Implemented and verified (now live) | OAT-24 (exported; production caller in `observe-views.ts`) |
| F-09 drying ceiling | Implemented and verified (documented) | OAT-25 (oats 60 °C, dry_bean 35 °C); `lat.md/crop-operations.md` |

No fixed-seed 365-day dispatcher run was executed, so economic viability remains
unprobed. Golden/reference artifacts were not regenerated.
