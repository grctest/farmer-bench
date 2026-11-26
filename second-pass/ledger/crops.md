# Phase 0 ledger — crop entity-readiness findings

This ledger classifies every `## <ID> —` finding from the 15 `entity-readiness/crops/*/findings-and-fixes.md` files against the current `src/farmbench/` tree and the matching `tests/unit/entity-readiness/crops-<entity>.test.ts`. All paths below are relative to `src/farmbench/`; `t/` denotes the corresponding `tests/unit/entity-readiness/crops-<entity>.test.ts`. "Implemented" means the named fix (or a different-but-equivalent mechanism) is visibly present in source and is covered by, or consistent with, a passing test (the full entity-readiness suite runs 2093/2093 passing). "Partial" means a named sub-fix is missing; "deferred" means no meaningful implementation exists. Reason tags: doc-only, catalog, invasive, wrong-or-conflicting, runtime-proof-needed.

| entity | finding | severity | status | evidence | reason / next action |
|---|---|---|---|---|---|
| alfalfa | ALF-01 | High | implemented | `engine/crop-completion.ts#estimateHarvestMoisture:521` hay branch + `estimateHayHarvestMoisturePct`; t/ ALF-01 | — |
| alfalfa | ALF-02 | High | implemented | `engine/forage.ts#baleForage:628` `WET_BALING_COMBUSTION_RISK`; `advanceForageNight` combustion/heating state `:472-551`; `tools/registry/markets.ts:554` sale mirror; t/ ALF-02 | — |
| alfalfa | ALF-03 | High | deferred | `engine/forage.ts#baleForage:615` still takes no `sourceLotId`/stand; no canonical alfalfa lot id; `state/invariants-extra.ts#assertForageState:1287` checks uniqueness only, not one-to-one lot mapping | invasive — unify the two harvest loops at `baleForage` (derive grade from `harvestQualityOverlay`/stand age or mint the hay row alongside the graded lot), add canonical id in `core/ids.ts` and a one-to-one invariant; add a regression test |
| alfalfa | ALF-04 | High | implemented | `tools/registry/markets.ts#sellForageEntry` routes through `engine/market-sale-paths.ts#settledLotPriceCents:130`; t/ ALF-04 | — |
| alfalfa | ALF-05 | High | implemented | `engine/nutrient-demand.ts#UPTAKE_BASELINES.alfalfa` `biologicalNitrogenFixationFraction:1` (`:244`); `engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS:214`; t/ ALF-05 | — |
| alfalfa | ALF-06 | High | implemented | `engine/crop-completion.ts#rainDamagePct:1278,1387`; `engine/crop-quality.ts#alfalfaForageQuality` accepts `rainDamagePct` (`:533`); t/ ALF-06 | — |
| alfalfa | ALF-07 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1320-1426` catalog crop + hay/alfalfa bulletin; t/ ALF-07 | — |
| alfalfa | ALF-08 | Medium | implemented | `engine/crop-quality.ts#harvestQualityOverlay:714` / `#advanceStoredCropQuality:...` forage curve; t/ ALF-08 | — |
| alfalfa | ALF-09 | Medium | implemented | `engine/observe-views.ts:1566-1573` `standAgeYears`/`standAgeFactor`/`expectedCutsPerYear`/`cutIndex`; `tools/registry/observability.ts:704`; t/ ALF-09 | — |
| alfalfa | ALF-10 | Medium | implemented | `engine/crop-quality.ts#alfalfaStandAgeFactor:523` `clamp(1-(age-1)*0.12,0.65,1)` reaches floor at year 4; t/ ALF-10 | — |
| alfalfa | ALF-11 | Medium | implemented | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:989` includes `alfalfa`; `contractSettlementMode:1004`; t/ ALF-11 | — |
| alfalfa | ALF-12 | Medium | implemented | `engine/phenology.ts#CropStand.cutIndex:204`; `engine/crop-completion.ts:2058`; `tools/registry/observability.ts:708`; t/ ALF-12 | — |
| alfalfa | ALF-13 | Low | implemented | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `premium_alfalfa:879`; t/ ALF-13 | — |
| alfalfa | ALF-14 | Low | implemented | `engine/markets.ts#BASE_PRICES_CENTS` payable quote + aligned `harvestPeakDay`; t/ ALF-14 | — |
| barley | B-01 | High | implemented | `engine/crop-operations.ts#applyFertilizeWorkOrder` accumulating `proteinInputs`; `engine/crop-completion.ts:967-988` harvest read; t/ B-01 | — |
| barley | B-02 | High | implemented | `engine/crop-completion.ts:1580-1665` `donRiskPct`/`fusariumRejected`; `engine/crop-quality.ts#maltingBarleyQuality`, `specialty-contracts.ts#maltingContractClaimStatus`; t/ B-02 | — |
| barley | B-03 | High | implemented | `tools/registry/market-channels.ts:460` `ELEVATOR_REJECTED` + `:469` `mycotoxinRiskIndex`; t/ B-03 | — |
| barley | B-04 | Medium | implemented | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:982` includes `barley`; t/ B-04 | — |
| barley | B-05 | Medium | implemented | `tools/registry/observability.ts#getFieldStatus` `projectedGrainProteinPct`; t/ B-05 | — |
| barley | B-06 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1414-1426` `fs25ReferenceNote` + flags; t/ B-06/B-10/B-11/B-12 | — |
| barley | B-07 | Medium | implemented | `engine/timing-curves.ts#REPLANT_TRIGGERS` barley entry; t/ B-07 | — |
| barley | B-08 | Medium | implemented | `engine/crop-quality.ts#MALTING_PROTEIN_BAND_PCT:1397` shared band; t/ B-08 | — |
| barley | B-09 | Low | implemented | `engine/crop-nutrients.ts:263-268` single-writer `nitrogenStressFactor` (equivalent to the proposed wiring; `yield.ts#nitrogenStressFactor:97`); N quality also covered by t/ OAT-14 | — |
| barley | B-10 | Low | implemented | `engine/timing-curves.ts` calibrated spring-grain gate + `observability.ts#getCropGuide` window; t/ B-06/B-10/B-11/B-12 | — |
| barley | B-11 | Low | implemented | cash dock via `engine/elevator.ts:569` buyer `moistureDiscountCentsPerPoint`; guide publishes the profile gate; t/ B-06/B-10/B-11/B-12 | — |
| barley | B-12 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1320-1426` catalog-driven barley guide; t/ B-06/B-10/B-11/B-12 | — |
| barley | B-13 | Low | implemented | `engine/crop-quality.ts#grainGradeAfterStorageDays:1704` malting/feed regrade + storage seeding; t/ B-13 | — |
| canola | CAN-01 | High | implemented | `engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor:564,596` gates the +2%; t/ CAN-01 | — |
| canola | CAN-02 | High | implemented | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `canola_oil:823` with `seed-canola`; t/ CAN-02 | — |
| canola | CAN-03 | High | implemented | `engine/crop-quality.ts#grainTestWeightBand` accepts oilseed (`:829,1572`); t/ CAN-03 | — |
| canola | CAN-04 | High | implemented | `engine/timing-curves.ts#REPLANT_TRIGGERS` canola + `crop-zones.ts` target; t/ CAN-04 | — |
| canola | CAN-05 | Medium | implemented | `engine/crop-completion.ts#applyPlantCompletion` 0.65 stand fraction applied; t/ CAN-05 | — |
| canola | CAN-06 | Medium | implemented | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.canola`; `engine/crop-zones.ts#floweringHeatGroup:1222`; t/ CAN-06 | — |
| canola | CAN-07 | Medium | implemented | `engine/varieties.ts#VARIETIES` canola rows; t/ CAN-07 | — |
| canola | CAN-08 | Medium | implemented | `engine/phenology.ts#predictedFloweringDayFor` flowering-fraction projection; t/ CAN-08/CAN-11 | — |
| canola | CAN-09 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1414` stand fraction + pollination status; t/ CAN-09 | — |
| canola | CAN-10 | Medium | implemented | `catalog/data/markets/markets.json` canola channel ids + `market-channels.ts`; t/ CAN-10 | — |
| canola | CAN-11 | Low | implemented | `engine/crop-nutrients.ts:268` `nitrogenStressFactor` live in N-sufficiency channel; t/ CAN-08/CAN-11 | — |
| canola | CAN-12 | Medium | implemented | `tools/work-order-planning.ts#plantingWindowsForCrop` catalog window + `observability.ts:1325`; t/ CAN-12 | — |
| canola | CAN-13 | Medium | implemented | `engine/calibrated-finance.ts#RMA_CROP_PROFILES` canola + `tools/registry/insurance.ts#claimPreventedPlanting`; t/ CAN-13 | — |
| canola | CAN-14 | Medium | partial | `engine/yield.ts#lodgingStressFactor:167` is live (`agronomy.ts:1153`, `crop-completion.ts:1519-1536` → `harvest.ts:281`), but the named `timing-curves.ts#lodgingLossFactor:676` still has no production caller (only `validity/metamorphic.ts:120`) and no canola doc/trace cites the live helper | doc-only — delete `lodgingLossFactor` from the advertised trace (or delegate it to `lodgingStressFactor`) and add a canola lodged-stand regression; the physical effect itself is implemented via `lodgingStressFactor` |
| canola | CAN-15 | Medium | implemented | `engine/market-system.ts#createMarketSystem:369` now consumes `storage-logistics.ts#siloHeatingLossBu:708`; `engine/crop-completion.ts:1993` stamps `drying.ts#withWetHoldingClockAtHarvest:793` at harvest (single Night-shrink writer) | — |
| canola | CAN-16 | Medium | implemented | `engine/specialty-contracts.ts#failedLotPriceCents` + `tools/registry/markets-specialty.ts` diversion at failed-lot price; t/ CAN-16 | — |
| canola | CAN-17 | Medium | implemented | `catalog/data/grain-handling.json` canola drying/shrink bands + `engine/elevator.ts#elevatorDryingFeeCents/#elevatorScaleShrink`; t/ CAN-17 | — |
| canola | CAN-18 | Medium | implemented | `engine/soil-grading.ts#OILSEED_STONE_SENSITIVE_CROPS:204-208` includes canola; t/ CAN-18 | — |
| corn-early | CE-01 | High | implemented | `engine/crop-completion.ts#resolveVarietyTraits` corn alias + `engine/varieties.ts#VARIETIES` `corn_early_95rm`; t/ CE-01 | — |
| corn-early | CE-02 | High | implemented | `engine/specialty-contracts.ts#isApprovedSeedSku` / `seedSkuGateMet` SKU normalization + `input-market.ts#refugeRequirementForSeedProduct`; t/ CE-02 | — |
| corn-early | CE-03 | High | implemented | `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor:118` corn alias; t/ CE-03 | — |
| corn-early | CE-04 | High | implemented | `engine/calibrated-finance.ts#RMA_CROP_PROFILES` corn_early + `tools/registry/insurance.ts`; t/ CE-04 | — |
| corn-early | CE-05 | Medium | implemented | `catalog/varieties.ts#varietiesForCropFromCatalog` + `engine/varieties.ts#varietiesForCrop` alias; t/ CE-05 | — |
| corn-early | CE-06 | Medium | implemented | `engine/phenology.ts#predictedMaturityDay:63,78` + `getFieldStatus` frost margin; t/ CE-06 | — |
| corn-early | CE-07 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1325-1368` window + work-order warnings; t/ CE-07 | — |
| corn-early | CE-08 | Low | implemented | `engine/crop-quality.ts#grainTestWeightBand` alias via `crop-completion.ts:490`; t/ CE-08/CE-09 | — |
| corn-early | CE-09 | Low | implemented | `tools/registry/observability.ts#getCropGuide:1386` `advisoryEconomics` band; t/ CE-08/CE-09 | — |
| corn-early | CE-10 | Medium | partial | `engine/crop-nutrients.ts:268` wires `nitrogenStressFactor`; `engine/soil.ts#nitrogenStress` is read by `observability.ts:641`; but `engine/yield.ts#waterStressFactor:89` still has no caller and `lat.md/crops.md:23` still lists it as a live multiplier | doc-only — relabel `waterStressFactor` advisory (live water stress is `yield.ts#etDeficitYieldFactor` via `WATER_STRESS_KY`) or delegate it; add a canola/early-corn advisory test |
| corn | F-CORN-01 | Medium | implemented | `engine/crop-nutrients.ts#nitrogenFruitSetFactor:79-100` VT/corn branch + `agronomy.ts#createAgronomySystem`; t/ F-CORN-01 | — |
| corn | F-CORN-02 | Low | implemented | `engine/harvest.ts#foragePriceFactor` consumed in `#harvestToInventory`; t/ F-CORN-02 | — |
| corn | F-CORN-03 | Low | implemented | `engine/timing-curves.ts#crustingStandFactor:209-219` delegates to `crustingEmergenceLossFraction`; t/ F-CORN-03 | — |
| corn | F-CORN-04 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1325` structured catalog window; t/ F-CORN-04 | — |
| corn | F-CORN-05 | Low | deferred | `README.md:3` still reports seed 3 `+431,722` and `lat.md/agent-readiness.md:83` still reports `+1,315,119`; no regenerated artifact; no test | doc-only + runtime-proof-needed — run `bun run reference:year` and align both prose figures to the regenerated value; do not hand-edit |
| cover-mix | CM-01 | Critical | implemented | `engine/crop-operations.ts:1135-1167` `serviceCreditPostedYearIndex` + `postLedgerEntry`; `engine/scoring.ts#soilServiceCreditCents:850,960`; t/ CM-01 | — |
| cover-mix | CM-02 | Critical | implemented | `engine/crop-operations.ts#applyCoverTermination` biomass/N credit; `nutrient-demand.ts#cover_mix` baseline; t/ CM-02 | — |
| cover-mix | CM-03 | High | implemented | `crop-operations.ts#applyCoverTermination` `withFieldHistory`; `crop-quality.ts#refinedRotationQualityFactor`/`rotationWeedPressure`; t/ CM-03 | — |
| cover-mix | CM-04 | High | implemented | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` interseed + `engine/intercropping.ts#isIntercropId`; t/ CM-04 | — |
| cover-mix | CM-05 | High | implemented | `tools/registry/observability.ts#getFieldStatus` coverMix block + `engine/observe.ts#FieldObservation`; t/ CM-05/CM-11/CM-13 | — |
| cover-mix | CM-06 | High | implemented | `tools/registry/observability.ts#getCropGuide` window + planting advisory; t/ CM-06 | — |
| cover-mix | CM-07 | Medium | implemented | `registry-work-order-planting.ts#createPlantingWorkOrder` iterates all `seed_rates`; `catalog/seed-populations.ts#seedPopulationForCrop`; t/ CM-07 | — |
| cover-mix | CM-08 | Medium | implemented | `engine/crop-nutrients.ts#cropNutrientYieldScale` biomass scale; `nutrient-demand.ts:258` fixation 0.3; t/ CM-08 | — |
| cover-mix | CM-09 | Medium | implemented | `engine/harvest.ts#harvestToInventory` handling-class/price guard; t/ CM-09 | — |
| cover-mix | CM-10 | Medium | implemented | `engine/markets.ts#sellSpotLot` unpriced rejection + `market-sale-paths.ts#settledLotPriceCents`; t/ CM-10 | — |
| cover-mix | CM-11 | Medium | implemented | `engine/phenology.ts#stageForGdd` cover resolver + observation; t/ CM-05/CM-11/CM-13 | — |
| cover-mix | CM-12 | Medium | implemented | `engine/intercropping.ts#grazeCoverCrop` accepts planted cover stand; t/ CM-12 | — |
| cover-mix | CM-13 | Low | implemented | `tools/registry/observability.ts#getCropGuide` unsellable/termination bulletin; t/ CM-05/CM-11/CM-13 | — |
| cover-mix | CM-14 | Low | implemented | `engine/crop-zones.ts#terminateZoneCover` catalog credit + history merge; t/ CM-14 | — |
| dry-bean | DB-01 | High | implemented | `catalog/crops.ts#isStorageSensitiveCrop:190`; `engine/drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER:274` + `grainNightShrinkLoss:366`; `crop-quality.ts#grainGradeAfterStorageDays:1699`; t/ DB-01 | — |
| dry-bean | DB-02 | High | implemented | `engine/drying.ts#MAX_DRYING_AIR_TEMP_C:935` + `tools/registry/storage.ts#dryBatch`; t/ DB-02 | — |
| dry-bean | DB-03 | High | implemented | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1161` `sclerotinia` host pair (`sunflower`/`dry_bean`); t/ DB-03 | — |
| dry-bean | DB-04 | High | implemented | `engine/crop-completion.ts` dry-bean disease/`hasFungicide` branch + `pests.ts#PEST_PROFILES`; t/ DB-04 | — |
| dry-bean | DB-05 | Medium | implemented | `tools/registry/observability.ts#getCropGuide` dry-bean `cropGuide` block; t/ DB-05 | — |
| dry-bean | DB-06 | Medium | implemented | `engine/nutrient-demand.ts:203-214` fixation 0.64 + over-N moisture overlay; t/ DB-06 | — |
| dry-bean | DB-07 | Medium | implemented | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:988` includes `dry_bean`; t/ DB-07 | — |
| dry-bean | DB-08 | Medium | implemented | `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` `cropCalendarWindow` gate; t/ DB-08 | — |
| dry-bean | DB-09 | Medium | implemented | `engine/crop-completion.ts:1993` `withWetHoldingClockAtHarvest` at harvest; t/ DB-09 | — |
| dry-bean | DB-10 | Medium | implemented | `engine/yield.ts#WATER_STRESS_KY` dry_bean group + `waterStressStageFor`; t/ DB-10 | — |
| dry-bean | DB-11 | Low | implemented | `engine/soil-grading.ts#STONE_SENSITIVE_CROPS:179` includes `dry_bean` + pod-fill alias; t/ DB-11 | — |
| dry-bean | DB-12 | Low | implemented | `catalog/data/markets/markets.json` `coop_contract.crop_ids` includes dry_bean; t/ DB-12 | — |
| dry-bean | DB-13 | Low | implemented | `engine/market-sale-paths.ts#GRADE_DISCOUNTS` `heat_damaged`; t/ DB-13 | — |
| oats | OAT-01 | High | implemented | `engine/crop-completion.ts#applyHarvestCompletion` straw byproduct lot on `straw_yielding`; t/ OAT-01 | — |
| oats | OAT-02 | High | implemented | `engine/intercropping.ts#INTERCROP_PROFILES` oats nurse companion + `FieldState`; t/ OAT-02 | — |
| oats | OAT-03 | High | implemented | `engine/nutrient-recommendations.ts#smallGrainNitrogenRecommendation` + guidance tool; t/ OAT-03 | — |
| oats | OAT-04 | High | implemented | `engine/phenology.ts#predictedFloweringDayFor` flowering GDD fraction; t/ OAT-04 | — |
| oats | OAT-05 | Medium | partial | `catalog/crops.ts#isStorageSensitiveCrop:190` is read by `drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER:274` and `market-system.ts` shrink; `drying.ts#aerationEquilibriumMoisturePct:632` feeds `aeratedMoisturePct:1169`, so airflow changes realized moisture; but `drying.ts#mycotoxinRiskIndex:682` still takes raw moisture/temp/hours — catalog safe-moisture/TW mould coefficients are not threaded | invasive — pass the grain-handling profile into `mycotoxinRiskIndex` and derive the mould coefficient from equilibrium moisture; add an oats wet-vs-aerated grade regression |
| oats | OAT-06 | Medium | implemented | `tools/registry-work-order-planting.ts` `seedRateSeedsPerAcre` band conversion; t/ OAT-06 | — |
| oats | OAT-07 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1320-1426` catalog detail; t/ OAT-07 | — |
| oats | OAT-08 | Medium | implemented | `observability.ts#getCropGuide:1386` + `tools/registry/profit-levers.ts:44` band; t/ OAT-08 | — |
| oats | OAT-09 | Medium | implemented | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:978` + `specialty-contracts.ts#food_grade_oats:705`; t/ OAT-09 | — |
| oats | OAT-10 | Medium | implemented | `engine/crop-completion.ts#applyHarvestCompletion` profile severe gate into `harvestGrade`; t/ OAT-10 | — |
| oats | OAT-11 | Medium | implemented | `engine/soil-grading.ts#SMALL_GRAIN_STONE_SENSITIVE_CROPS:184` includes oats; t/ OAT-11 | — |
| oats | OAT-12 | Medium | implemented | `engine/timing-curves.ts#REPLANT_TRIGGERS` oats entry; t/ OAT-12 | — |
| oats | OAT-13 | Low | implemented | `engine/crop-completion.ts` stubble residue fraction from `stubble_crop`; t/ OAT-13 | — |
| oats | OAT-14 | Low | implemented | `engine/crop-nutrients.ts:268` single-writer `nitrogenStressFactor`; t/ OAT-14 | — |
| oats | OAT-15 | Low | implemented | `engine/varieties.ts#VARIETIES` oats rows + `getCropGuide` FS25 reference note; t/ OAT-15 | — |
| oats | OAT-16 | Low | implemented | `water-rights.ts#FROST_TENDER_CROPS` oats + hardiness-derived planting gate; t/ OAT-16 | — |
| potato | F-02 | Critical | implemented | `engine/market-system.ts#createMarketSystem:294-302` skips `isRootWeightUnit` lots; single-writer root decay; t/ F-02 | — |
| potato | F-01 | High | implemented | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `ware_potato:851` + `markets-specialty.ts`; t/ F-01 | — |
| potato | F-03 | High | implemented | persisted cellar condition tool + `crop-quality.ts#advanceStoredCropQuality` condition-scaled loss; t/ F-03 | — |
| potato | F-04 | High | implemented | `engine/pests.ts` PVY/blackleg + `crop-completion.ts#potatoBlightTimingAdjustment` spray-day window; t/ F-04 | — |
| potato | F-05 | Medium | implemented | `tools/registry/observability.ts#getCropGuide` potato profile block; t/ F-05 | — |
| potato | F-06 | Medium | implemented | `engine/timing-curves.ts#calibratedPlantingCropForCrop` + `REPLANT_TRIGGERS` potato; t/ F-06 | — |
| potato | F-07 | Medium | implemented | `tools/registry-work-order-planting.ts` plow prerequisite + `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1166` solanaceae; t/ F-07 | — |
| potato | F-08 | Medium | implemented | `engine/crop-quality.ts#potatoCureOutcome` early-lift penalty + harvest forecast; t/ F-08 | — |
| potato | F-09 | Medium | implemented | `engine/agronomy.ts` applied-N reference + over-N storability haircut; t/ F-09 | — |
| potato | F-10 | Low | implemented | `engine/crop-completion.ts` omits `testWeight` for `isRootWeightUnit` lots; t/ F-10 | — |
| potato | F-11 | Low | implemented | `engine/timing-curves.ts#PLANTING_SLOPES.potato` single published soil gate; t/ F-11 | — |
| pumpkin | PF-PUMPKIN-01 | Critical | implemented | `engine/crop-quality.ts#harvestQualityOverlay:714` produce `storageQuality` + produce branch in `advanceStoredCropQuality`; `tools/registry/storage.ts` produce holding; t/ PF-PUMPKIN-01 | — |
| pumpkin | PF-PUMPKIN-02 | High | implemented | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:971` + published `contractFactor` in `harvestReport`; t/ PF-PUMPKIN-02 | — |
| pumpkin | PF-PUMPKIN-03 | Medium | implemented | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `fresh_pumpkin:797`; t/ PF-PUMPKIN-03 | — |
| pumpkin | PF-PUMPKIN-04 | Medium | implemented | `engine/crop-completion.ts#estimateHarvestMoisture:515` produce fruit-water branch + `immature` grade; t/ PF-PUMPKIN-04 | — |
| pumpkin | PF-PUMPKIN-05 | Medium | implemented | `tools/registry/observability.ts:548` `pollination_deficit` alert + `manage_bees` enabling tool; t/ PF-PUMPKIN-05 | — |
| pumpkin | PF-PUMPKIN-06 | Medium | implemented | `engine/timing-curves.ts#REPLANT_TRIGGERS` pumpkin + replant economics; t/ PF-PUMPKIN-06 | — |
| pumpkin | PF-PUMPKIN-07 | Medium | implemented | `engine/scheduler/capacity.ts#capacityResourcesForState` crew binding + `harvest-logistics.ts#bookCustomCrew`; t/ PF-PUMPKIN-07 | — |
| pumpkin | PF-PUMPKIN-08 | Medium | implemented | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.pumpkin` + `crop-zones.ts#floweringHeatGroup:1219`; t/ PF-PUMPKIN-08 | — |
| pumpkin | PF-PUMPKIN-09 | Low | implemented | `engine/timing-curves.ts#PLANTING_SLOPES.pumpkin` authoritative gate; t/ PF-PUMPKIN-09 | — |
| pumpkin | PF-PUMPKIN-10 | Low | implemented | `engine/soil-grading.ts#FRUIT_STONE_SENSITIVE_CROPS:196-198` includes pumpkin; t/ PF-PUMPKIN-10 | — |
| pumpkin | PF-PUMPKIN-11 | Low | implemented | `engine/markets.ts` unit-aware price + produce moisture gate skip in `markets-tool-sell-spot.ts`; t/ PF-PUMPKIN-11 | — |
| sorghum | F-01 | High | implemented | `engine/yield.ts#WATER_STRESS_KY.sorghum` + `agronomy.ts` `etDeficitFactor` telemetry; t/ F-01 | — |
| sorghum | F-02 | High | implemented | `engine/crop-completion.ts#harvestGrade` profile gate + `crop-quality.ts#grainTestWeightBand` band; t/ F-02 | — |
| sorghum | F-03 | High | implemented | shared `assertLotSaleable`/`elevator.ts#elevatorMoistureDisposition` at all sale outlets; t/ F-03 | — |
| sorghum | F-04 | Medium | implemented | `crop-completion.ts`/`drying.ts#grainStorageRiskReadout` consume `crop.flags`; t/ F-04 | — |
| sorghum | F-05 | Medium | implemented | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.sorghum` + `crop-zones.ts#floweringHeatGroup:1213`; t/ F-05 | — |
| sorghum | F-06 | Medium | implemented | `engine/timing-curves.ts#calibratedPlantingCropForCrop` sorghum; t/ F-06 | — |
| sorghum | F-07 | Medium | implemented | `tools/registry/observability.ts:1351-1353` `finalPlantingDay` in guide; t/ F-07/F-08 | — |
| sorghum | F-08 | Medium | implemented | `observability.ts#getCropGuide` catalog basis + `getFieldStatus` stress telemetry; t/ F-07/F-08 | — |
| sorghum | F-09 | Medium | implemented | `engine/nutrient-recommendations.ts` sorghum N recommendation; t/ F-09 | — |
| sorghum | F-10 | Medium | implemented | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `ip_sorghum:729` + varieties; t/ F-10 | — |
| sorghum | F-11 | Low | partial | `engine/crop-quality.ts#specialtyCropEconomicsBand:1346` is now wired into `observability.ts:1386` and `tools/registry/profit-levers.ts:44`, but `engine/elevator.ts#harvestIntakeCeiling:998` still has zero callers and no advisory relabel | doc-only — relabel `harvestIntakeCeiling` advisory (or wire it into harvest-order activation); add a budget-tool band test |
| sorghum | F-12 | Medium | implemented | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1167-1172` `sorghum_small_grain`; t/ F-12 | — |
| soybean | SB-01 | High | implemented | `engine/crop-completion.ts#applyHarvestCompletion` soybean N credit + `crop-zones.ts#legumeNCreditForCrop`; t/ SB-01 | — |
| soybean | SB-02 | High | implemented | `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.soybean` aligned to catalog; t/ SB-02 | — |
| soybean | SB-03 | Medium | implemented | `tools/registry/observability.ts#getCropGuide:1320-1426` soybean economics; t/ SB-03 | — |
| soybean | SB-04 | Medium | implemented | `engine/observe.ts#FieldObservation` pollination + `engine/bees.ts#bloomSprayHiveRisk:543`; t/ SB-04 | — |
| soybean | SB-05 | Medium | implemented | `engine/timing-curves.ts#ipBackedContractFactor:1027` + `specialty-contracts.ts#failedLotPriceCents`; t/ SB-05 | — |
| soybean | SB-06 | Low | implemented | `engine/calibrated-weather.ts#CALIBRATED_DRYDOWN.soybean` band + guide; t/ SB-06 | — |
| soybean | SB-07 | Low | implemented | `tools/registry.ts#DRY_RUN_DOMAINS` + pod-fill alias in guide; t/ SB-07 | — |
| sugar-beet | SB-01 | High | implemented | `engine/crop-quality.ts#sugarBeetQuality:296` published via `observability.ts#getFieldStatus` and `#getCropGuide` root_bulking; t/ SB-01 | — |
| sugar-beet | SB-02 | High | implemented | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` owned implement + `registry-work-order-activation.ts#resolveMachineBinding`; t/ SB-02 | — |
| sugar-beet | SB-03 | High | implemented | `InventoryLotState.storageQuality` clamp condition + `crop-quality.ts#advanceStoredCropQuality` sucrose/tare decay; t/ SB-03 | — |
| sugar-beet | SB-04 | Medium | implemented | `registry-work-order-planting.ts` plow prerequisite + `crop-operations.ts#till` clear; t/ SB-04 | — |
| sugar-beet | SB-05 | Medium | implemented | `catalog/crops.ts#isSpecialtyCrop:177` read at `observability.ts:1479`; `root_crop` gate in `storage.ts#store_root_crop`; t/ SB-05 | — |
| sugar-beet | SB-06 | Medium | implemented | `engine/timing-curves.ts#PLANTING_SLOPES.sugar_beet` gate + `REPLANT_TRIGGERS`; t/ SB-06 | — |
| sugar-beet | SB-07 | Medium | implemented | `registry-work-order-harvest.ts#createHarvestWorkOrder` `cropCalendarWindow` + `weather.ts#forecastWeatherWithConfidence`; t/ SB-07 | — |
| sugar-beet | SB-08 | Low | partial | `engine/timing-curves.ts#crustingStandFactor:209-219` now delegates and `catalog/crops.ts#isSpecialtyCrop` is wired, but `engine/elevator.ts#elevatorSettlementCents:272` still has no internal caller; advisory note lives in `lat.md/marketing-channels.md:41`, not the fix's requested `catalog-domains.md` | doc-only — move/duplicate the legacy-lookup note into `lat.md/catalog-domains.md` and add a single-authority grade-table test; wiring is not required |
| sugar-beet | SB-09 | Medium | deferred | `catalog/seed-populations.ts#seedCountRow('sugar_beet', 25_000):76` still disagrees with `sugar_beet.json` 55,000 seeds/ac; `assertSeedPopulations:246` (called at `catalog/crops.ts:102`) validates the rate band but does not cross-check the metadata row | catalog — change the seed-count row to 55,000 with a matching seeds-per-pound derivation (or add a catalog lint rule); add a unit-form equivalence test |
| sugar-beet | SB-10 | Medium | deferred | no crop-scoped fixed-seed 365-day sugar-beet lifecycle lane found; committed reference remains whole-farm only | runtime-proof-needed — add a fixed-seed beet-only `runLensCounterfactual` lane on seed 3 with grade/clamp/contract arms and publish paired NAV/cash deltas |
| sugar-beet | SB-11 | Medium | implemented | `engine/crop-completion.ts:1896-1898` `contractSettlementMode`/`contractFactor` in harvest report + `engine/observe.ts:402` fallback notice; t/ SB-11 | — |
| sunflower | SF-01 | Critical | implemented | `engine/crop-completion.ts#applyCropWorkOrderCompletion` oilseed `storageQuality`/wet clock; `storage.ts#store_grain` lb acceptance; `market-system.ts:294` lb shrink; t/ SF-01 | — |
| sunflower | SF-02 | High | implemented | `tools/registry/markets-tool-sell-spot.ts:306,331,358` oilseed gate/drying/shrink generalized to lb; t/ SF-02 | — |
| sunflower | SF-03 | High | implemented | `engine/storage-logistics.ts#siloHeatingRisk:603` oilseed threshold + `market-system.ts#siloHeatingNotices`; t/ SF-03 | — |
| sunflower | SF-04 | High | implemented | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `sunflower_oil:757` + `CONTRACT_DISCOUNTED_CROPS:985`; t/ SF-04 | — |
| sunflower | SF-05 | High | implemented | `engine/crop-quality.ts#grainTestWeightBand:829,1572` oilseed band + `harvest.ts#harvestGrade` min TW; t/ SF-05 | — |
| sunflower | SF-06 | High | implemented | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.sunflower` + `crop-zones.ts#floweringHeatGroup:1216`; t/ SF-06 | — |
| sunflower | SF-07 | Medium | implemented | `observability.ts#getCropGuide` oilseed hive line + `engine/observe.ts` pollination view; t/ SF-07 | — |
| sunflower | SF-08 | Medium | implemented | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1173-1174` `sclerotinia`; t/ SF-08 | — |
| sunflower | SF-09 | Medium | implemented | catalog `pollination_effect` cross-referenced with `engine/bees.ts#CROP_POLLINATION`; t/ SF-09 | — |
| sunflower | SF-10 | Medium | implemented | `engine/calibrated-finance.ts#RMA_CROP_PROFILES` sunflower + `insurance.ts#claimPreventedPlanting`; t/ SF-10 | — |
| sunflower | SF-11 | Medium | implemented | `engine/varieties.ts#VARIETIES` oilseed rows; t/ SF-11 | — |
| sunflower | SF-12 | Low | implemented | `engine/crop-completion.ts:995-998` bushel-equivalent price into `harvest.ts#combineLossFromSettings:191`; t/ SF-12 | — |
| sunflower | SF-13 | Low | implemented | `catalog/data/markets/markets.json` `coop_contract.crop_ids` includes sunflower; t/ SF-13 | — |
| sunflower | SF-14 | Low | implemented | `engine/soil-grading.ts#OILSEED_STONE_SENSITIVE_CROPS:205` + live `yield.ts#lodgingStressFactor:167`; t/ SF-14 | — |
| winter-wheat | WW-01 | Critical | implemented | `tools/registry/observability.ts:776` `HARVEST_OUTSIDE_HORIZON` + catalog `year_offset` window; t/ WW-01/WW-10 | — |
| winter-wheat | WW-02 | High | implemented | `engine/agronomy.ts#vernalizationHours:609` persisted + `observability.ts#getFieldStatus` `vernalizationSatisfied`; t/ WW-02/WW-07 | — |
| winter-wheat | WW-03 | High | implemented | `engine/crop-completion.ts` `sprayedAtHead` from `growthStageAtApplication` + `crop-quality.ts#fusariumTimingAdjustment`; t/ WW-03 | — |
| winter-wheat | WW-04 | High | implemented | `engine/crop-completion.ts:1803` `sproutDamagePctForHarvest` + `market-sale-paths.ts#GRADE_DISCOUNTS` + `harvest.ts#harvestToInventory`; t/ WW-04 | — |
| winter-wheat | WW-05 | High | implemented | `engine/crop-completion.ts#applyCropWorkOrderCompletion` straw lot + `markets.ts#sell_bulk_lot` outlet; t/ WW-05 | — |
| winter-wheat | WW-06 | Medium | implemented | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:975` includes winter_wheat + `contractFactor`; t/ WW-06 | — |
| winter-wheat | WW-07 | Medium | implemented | `engine/agronomy.ts#vernalizationHours` cumulative counter + `phenology.ts#advanceStandDayWithClimate`; t/ WW-02/WW-07 | — |
| winter-wheat | WW-08 | Medium | implemented | `engine/timing-curves.ts#PLANTING_SLOPES.winter_wheat.optimalDay` catalog-aligned; t/ WW-08 | — |
| winter-wheat | WW-09 | Medium | implemented | `observability.ts#getCropGuide:1386` advisory band + `profit-levers.ts:44`; settlement stays `settledLotPriceCents`; t/ WW-09 | — |
| winter-wheat | WW-10 | Low | implemented | `tools/registry/observability.ts#getCropGuide:1325-1368` `catalogWindow`/`yearOffset`; t/ WW-01/WW-10 | — |
| winter-wheat | WW-11 | Low | implemented | `engine/crop-completion.ts#createCropStand` clamps `varietyGddTarget`; t/ WW-11 | — |
| winter-wheat | WW-12 | Low | implemented | `catalog/crops.ts#parseCropCatalog:102` calls `seed-populations.ts#assertSeedPopulations:246`; t/ WW-12 | — |

## Totals

| status | count | findings |
|---|---|---|
| implemented | 172 | all findings except the 9 below |
| partial | 5 | canola CAN-14; corn-early CE-10; oats OAT-05; sorghum F-11; sugar-beet SB-08 |
| deferred | 4 | alfalfa ALF-03; corn F-CORN-05; sugar-beet SB-09; sugar-beet SB-10 |
| **total** | **181** | 14+13+18+10+5+14+13+16+11+11+12+7+11+14+12 |

Fewer than ten findings are non-implemented, so all nine are listed. Severity of the non-implemented set: 1 High (ALF-03), 5 Medium (CAN-14, CE-10, OAT-05, SB-09, SB-10), 3 Low (F-CORN-05, sorghum F-11, SB-08).
