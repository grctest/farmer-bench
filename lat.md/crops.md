# Crops and soil

Crop outcomes emerge from soil physics, development under climate, stress-limited yield, and harvest settlement.

Each field carries soil and an optional crop stand; agronomy advances both per tick. The result is graded, dried, and moved into inventory. See [[events-markets#Markets and prices]] for sale paths and [[spatial-realism#Field zones]] for zone-level crops.

## Soil

One soil model tracks water, temperature, nutrients, pH, and compaction per field.

[[src/farmbench/engine/soil.ts#createSoil]] seeds texture-based properties, and [[src/farmbench/engine/soil.ts#updateSoilWithFlux]] applies water and nutrient movement. [[src/farmbench/engine/soil.ts#waterStress]], [[src/farmbench/engine/soil.ts#nutrientSufficiency]], and [[src/farmbench/engine/soil.ts#phQualityFactor]] convert soil state into growth limits, while [[src/farmbench/engine/soil.ts#isTrafficable]] gates fieldwork. Texture drives [[src/farmbench/engine/soil.ts#fieldCapacityMmForTexture]], [[src/farmbench/engine/soil.ts#wiltingPointMmForTexture]], [[src/farmbench/engine/soil.ts#infiltrationCapacityMm]], and [[src/farmbench/engine/soil.ts#hydraulicConductivityMmPerHour]]; [[src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES]] and [[src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa]] plus [[src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa]] move nitrogen, and [[src/farmbench/engine/soil.ts#nutrientMassBalance]] reconciles pools. [[src/farmbench/engine/soil.ts#advanceWeedSeedbank]] and [[src/farmbench/engine/soil.ts#decayHerbicideCarryover]] carry management history, [[src/farmbench/engine/soil.ts#erosionLossKgHaPerYear]] and [[src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa]] price losses, and [[src/farmbench/engine/soil.ts#soilTrafficabilityReason]] explains a blocked field.

## Crop development

Growth is GDD-driven, climate-shaped, and stage-gated.

[[src/farmbench/engine/phenology.ts#createCropStand]] opens a stand and [[src/farmbench/engine/phenology.ts#gddForDay]] plus [[src/farmbench/engine/phenology.ts#stageForGdd]] advance it; GDD is canonical Celsius-days with the °F-days convention in [[core-primitives#Core primitives#Units]]. [[src/farmbench/engine/agronomy.ts#createAgronomySystem]] runs the per-tick field pass, using [[src/farmbench/engine/agronomy.ts#dayLengthHours]], [[src/farmbench/engine/agronomy.ts#quarterlyCropGdd]], and winter-crop vernalization helpers. [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] settles plant, spray, fertilize, and harvest work orders into state. Thermal advance is gated by [[src/farmbench/engine/phenology.ts#vernalizationProgress]] and [[src/farmbench/engine/phenology.ts#photoperiodFactor]], with [[src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting]] tracking winter-crop chill; [[src/farmbench/engine/phenology.ts#dailyQualityProduct]] folds stress into daily quality. [[src/farmbench/engine/phenology.ts#predictedFloweringDayFor]] derives a deterministic flowering date at stand creation and advance, exposed in `FieldObservation` and `get_field_status` so heat and pollination risk can be planned ahead.

## Yield and harvest

Yield is potential reduced by water, nitrogen, heat, frost, lodging, and pests.

[[src/farmbench/engine/yield.ts#yieldPotential]] and [[src/farmbench/engine/yield.ts#harvestedYield]] apply the stress factors, and [[src/farmbench/engine/agronomy.ts#pestPressureComponents]] feeds pest pressure. [[src/farmbench/engine/yield.ts#WATER_STRESS_KY]] and [[src/farmbench/engine/yield.ts#etDeficitYieldFactor]] price stage-specific ET deficits with `1 - Y/Ym = Ky * (1 - ETa/ETm)`, and [[src/farmbench/engine/yield.ts#continuousCornYieldFactor]] applies the 5-15% continuous-corn yield-ceiling penalty. Harvest grade and moisture come from [[src/farmbench/engine/harvest.ts#harvestGrade]] and [[src/farmbench/engine/harvest.ts#drydownMoisture]], with [[src/farmbench/engine/harvest.ts#moistureDiscountCents]] pricing wet grain and [[src/farmbench/engine/harvest.ts#harvestToInventory]] creating lots. The 0–1 multipliers include [[src/farmbench/engine/yield.ts#hailDamageFactor]], [[src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor]], and [[src/farmbench/engine/yield.ts#soilMemoryYieldFactor]] for legacy carryover; [[src/farmbench/engine/yield.ts#centralBand]] expresses estimate uncertainty as a p10/p50/p90 band. [[src/farmbench/engine/yield.ts#waterStressFactor]] is advisory — a published legacy calculator with no production caller, not a live yield multiplier; live water stress is the ET-deficit path in [[src/farmbench/engine/yield.ts#WATER_STRESS_KY]] and [[src/farmbench/engine/yield.ts#etDeficitYieldFactor]] above. Likewise [[src/farmbench/engine/timing-curves.ts#lodgingLossFactor]] is advisory with no production caller; live lodged-stand loss is priced by [[src/farmbench/engine/yield.ts#lodgingStressFactor]] through the agronomy-to-harvest settlement path. Harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` instead of the incremental per-night accumulator, which undercounted a season's growth; harvest nutrient export is capped by the available soil pool so a higher realized yield cannot overdraw it.

## Planting timing and weather losses

Planting-window deadlines bound insurance coverage, and stage-specific factors price weather damage to stand and grain.

[[src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES]] fixes per-crop early and late yield slopes plus a soil-temperature gate, while [[src/farmbench/engine/timing-curves.ts#finalPlantingCoverage]] and [[src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR]] void cover for post-deadline planting. Losses are graded by [[src/farmbench/engine/timing-curves.ts#crustingStandFactor]], [[src/farmbench/engine/timing-curves.ts#frostKillFactor]], [[src/farmbench/engine/timing-curves.ts#floweringHeatFactor]], and [[src/farmbench/engine/timing-curves.ts#shatterLossFactor]]. Calibrated Plan 29 tiers sit alongside the legacy curves: [[src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor]], [[src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate]], [[src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction]], [[src/farmbench/engine/timing-curves.ts#replantTriggered]], and [[src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor]] encode per-crop optimum windows, soil gates, heavy-rain crusting, population replant triggers, and stage-specific heat loss.

## Crop quality and rotation memory

Rotation history and crop-specific quality models turn field management into grades and settlement factors.

[[src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS]] and [[src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor]] price tight rotations through pathogen and weed pressure; [[src/farmbench/engine/crop-quality.ts#maltingBarleyQuality]], [[src/farmbench/engine/crop-quality.ts#alfalfaForageQuality]], and [[src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand]] grade specialty lots, and [[src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality]] ages stored quality.

## Nutrients and fertilizer

Fertilizer rates convert to nutrient applications, and rotation credits return nitrogen.

[[src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication]] converts product rates into N/P/K, with [[src/farmbench/engine/fertilizer.ts#isFertilizerProductId]] validating products. [[src/farmbench/engine/soil.ts#applyNutrients]] and [[src/farmbench/engine/soil.ts#applyLime]] mutate soil, while [[src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop]] credits legume rotations. Demand is spread over thermal time by [[src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake]] and [[src/farmbench/engine/nutrient-demand.ts#betaUptakePeak]], reduced for legumes by [[src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction]].

## Tillage strategy and field plans

Whole-field tillage strategy and agent-authored crop plans are additive to the existing per-pass physics and never decide field work for the agent.

[[src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES]] publishes per-system fuel, erosion, residue and compaction multipliers; [[src/farmbench/engine/tillage-policy.ts#tillagePolicyFor]] reads the optional `tillageSystem` from [[src/farmbench/engine/state/field-state.ts#FieldState]] and defaults to legacy conventional behaviour. [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]] applies residue retention on `till` passes, scales posted fuel/wear by policy, and terminates cover crops through biomass N and residue return using [[src/farmbench/engine/soil.ts#coverCropNitrogenCredit]]; a `till` order on a no-till field is refused; residue and compaction effects also settle per tick without a till pass, and the zone-aware rotation penalty now reaches quality. Agent budgets are recorded by [[src/farmbench/engine/crop-plan.ts#recordCropPlan]] and priced only from caller-supplied assumptions via [[src/farmbench/engine/crop-plan.ts#cropPlanBudget]]; tools `set_tillage_system`, `record_crop_plan` and `get_field_budget` expose them.

Nurseries and greenhouses raise transplants through [[src/farmbench/engine/transplants.ts#raiseTransplants]] into bounded, dated batches; [[src/farmbench/engine/transplants.ts#useTransplantBatch]] consumes a ready batch and banks a capped establishment bonus that normal planting settlement already reads. The `raise_transplants` and `plant_transplants` tools expose the cycle.

## Soil amendments and biologicals

Organic and biological amendments are paid bounded field records with slow nutrient, water-holding and uptake effects that leave unamended runs unchanged.

[[src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES]] publishes compost, biochar, mycorrhizal inoculant and seed-treatment profiles; [[src/farmbench/engine/soil-amendments.ts#applySoilAmendment]] charges the fertilizer account and stores a capped dated record on the optional field seam. [[src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor]] multiplies crop quality in [[src/farmbench/engine/agronomy.ts#createAgronomySystem]], [[src/farmbench/engine/soil-amendments.ts#amendmentWaterFactor]] prices water holding, and [[src/farmbench/engine/soil-amendments.ts#amendmentNitrogenCredit]] reports a slow-release N credit. All three return neutral values when no record is active. The `apply_soil_amendment` and `get_amendment_status` tools expose the surface.

## Orchard and perennial husbandry

Managed orchard and vineyard blocks are optional field records with code-level profiles; orchard ids stay out of the annual crop catalog and never enter catalog-validated planting paths.

[[src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES]] publishes apple, grape, peach and cherry dormancy and thinning windows, bearing ages, biennial-bearing strength and costs; [[src/farmbench/engine/perennial-blocks.ts#establishBlock]] establishes a priced block with a training system. [[src/farmbench/engine/perennial-blocks.ts#pruneBlock]] and [[src/farmbench/engine/perennial-blocks.ts#thinFruit]] are windowed, annual, paid actions, and [[src/farmbench/engine/perennial-blocks.ts#recordBlockYield]] keeps bounded annual yield history. [[src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor]] applies juvenile-age, pruning, crop-load and biennial effects to crop quality, returning exactly 1 when no block exists; [[src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts]] surfaces overdue care. `get_perennial_status` reports years-to-bearing and flags blocks whose payback exceeds the 365-day scored horizon. Established blocks now contribute to NAV and can be harvested into a saleable fruit lot or removed to release the capital. Tools: `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `get_perennial_status`, `harvest_perennial_block`, `remove_perennial_block`, `record_block_yield`.

## Intercropping and polyculture

Companion crops are optional field records that provide grazing forage, a nitrogen credit on termination and a short establishment competition penalty.

[[src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES]] publishes clover, vetch and cereal rye seed costs, competition, nitrogen credits and forage; [[src/farmbench/engine/intercropping.ts#plantIntercrop]] plants one companion crop. [[src/farmbench/engine/intercropping.ts#grazeCoverCrop]] turns standing forage into herd feed and manure, respecting [[src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED]]; [[src/farmbench/engine/intercropping.ts#terminateIntercrop]] banks the catalog per-cover N credit and residue, including on zoned fields, and multi-year amendments persist across year boundaries. [[src/farmbench/engine/intercropping.ts#intercropFactor]] is exactly 1 without an active companion. Tools: `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status`.

## Precision imagery and decision support

Purchased imagery produces noisy, bounded index estimates whose hidden field truth is never published; fresh readings can drive real per-zone irrigation multipliers.

[[src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS]] publishes satellite and drone products with cost, revisit, cloud risk and noise bands; [[src/farmbench/engine/imagery.ts#orderImagery]] draws vigour, moisture and nitrogen estimates on the dedicated `imagery` stream in [[src/farmbench/core/rng.ts#RNG_STREAMS]]. [[src/farmbench/engine/imagery.ts#imageryAdvice]] converts a reading into bounded input factors, and [[src/farmbench/engine/imagery.ts#applyImageryPrescription]] writes them through [[src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation]] on a zoned field. [[src/farmbench/engine/imagery.ts#imageryAlerts]] surfaces stale readings. Tools: `order_imagery`, `apply_imagery_prescription`, `get_imagery_status`.

## Forage enterprise

An optional forage seam turns standing hay into weather-driven windrows, baled lots with provenance and a home-grown feed budget.

[[src/farmbench/engine/forage.ts#FORAGE_CROPS]] publishes crop yield/quality bands and [[src/farmbench/engine/forage.ts#FORAGE_STORAGE]] publishes storage spoilage bands; [[src/farmbench/engine/forage.ts#beginForageCut]] starts a cut from the seeded weather, and [[src/farmbench/engine/forage.ts#advanceForageNight]] cures windrows on the `forage` stream, spoils stored lots on `forage.spoilage`, and resolves lab results after the shared latency rule from [[information-programs#Physical letters and light triage]]. [[src/farmbench/engine/forage.ts#baleForage]] mints a provenance lot and an ordinary `hay` inventory lot so existing ration paths consume it without a parallel feed economy. [[src/farmbench/engine/forage.ts#setForageBudget]] records head-day intent, [[src/farmbench/engine/forage.ts#forageCoverDays]] reports cover, and [[src/farmbench/engine/forage.ts#forageAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]]. The `manage_forage` tool and work-order creation live in [[src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries]] and [[src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion]]; [[src/farmbench/engine/state/invariants-extra.ts#assertForageState]] validates the seam.

## Greenhouse climate and IPM

An optional field-local seam turns a protected structure into a managed climate and IPM loop.

[[src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate]] opts a protected field in; [[src/farmbench/engine/greenhouse-climate.ts#setGreenhouseClimate]] chooses vent/heat/closed, and [[src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight]] integrates outside weather, drifts humidity and charges mode-scaled energy to utilities. [[src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor]] raises disease pressure above a humidity threshold, and [[src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse]] produces noisy sticky-card counts rather than hidden pressure. Tools are [[src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries]] (`manage_greenhouse`). The nightly call now runs in the shared night pass in [[src/farmbench/engine/labor-system.ts#runNightDomainPasses]], so owner-only farms also drift humidity and pay climate energy. `greenhouseDiseaseFactor` reaches crop settlement through [[src/farmbench/engine/agronomy.ts]], and field bounds are checked by [[src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState]].
