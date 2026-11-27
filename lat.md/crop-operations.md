# Crop operations

Interventions, nutrient uptake, hauling, quality grading, valuation, drying, and moisture settlement turn a standing crop into saleable lots.

These are the execution details behind [[crops#Crop development]] and [[crops#Yield and harvest]]. Every step posts to the ledger and updates inventory.

## Interventions

Seedbed, downforce, prescriptions, tile repair, spray efficacy, drift, and REI entry shape outcomes.

[[src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor]] and [[src/farmbench/engine/crop-interventions.ts#downForceEstablishmentFactor]] affect establishment. [[src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy]] and [[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]] grade spraying, while [[src/farmbench/engine/crop-interventions.ts#reiEntryOutcome]] handles re-entry.

## Nutrient uptake and settlement

Crop uptake, protein response, and harvest export settle nutrients back into soil.

[[src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake]] draws nutrients during growth and [[src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest]] removes them at harvest. [[src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor]] and [[src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen]] link nitrogen to quality.

## Hauling and storage

Hauling to elevators or bins has freight, fees, and spoilage consequences.

[[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] applies haul orders, while [[src/farmbench/engine/storage-logistics.ts]] covers bin preparation and spoilage. [[src/farmbench/engine/drying.ts#estimateDrying]] and [[src/farmbench/engine/drying.ts#safeStorageMoisture]] keep stored grain safe. [[src/farmbench/engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR]] bounds throughput, [[src/farmbench/engine/drying.ts#planDryerBatch]] and [[src/farmbench/engine/drying.ts#dryerBatchFuelGallons]] size batches and fuel, and [[src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct]] plus [[src/farmbench/engine/drying.ts#mycotoxinRiskIndex]] price aeration and warm wet storage. [[src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED]] and [[src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_BAITED]] scale spoilage by preparation, [[src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare]] grades mixing losses, [[src/farmbench/engine/storage-logistics.ts#siloHeatingRisk]] and [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]] track wet holding, and [[src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable]] bounds intake.

## Quality grading

Crop-specific quality models grade potatoes, sugar beets, alfalfa, and grain.

[[src/farmbench/engine/crop-quality.ts#potatoBlightQuality]] and [[src/farmbench/engine/crop-quality.ts#potatoCureOutcome]] price potato outcomes. [[src/farmbench/engine/crop-quality.ts#sugarBeetQuality]] and [[src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor]] cover other crops.

## Valuation and moisture

Standing-crop value and harvest moisture determine NAV and dockage.

[[src/farmbench/engine/crop-valuation.ts#growingCropValueCents]] values growing crops and [[src/farmbench/engine/crop-valuation.ts#perennialStandValueCents]] values stands. [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]] and [[src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct]] couple moisture to loss. [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct]] integrates weather into drydown, with [[src/farmbench/engine/harvest-moisture.ts#saturationVaporPressureKpa]] and [[src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity]] supplying vapour and humidity inputs. Calibrated corn/soybean moisture targets, VPD drydown bands, soybean EMC tracking and the 0.5 bu/ac shatter rule are in [[src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN]] via [[src/farmbench/engine/calibrated-weather.ts#calibratedDrydownRatePctPerDay]], [[src/farmbench/engine/calibrated-weather.ts#soybeanEmcMoisturePct]] and [[src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre]].

## Harvest losses and field history

Combine settings, header choice, rock ingestion, and rotation history add losses and quality effects beyond grade and moisture.

[[src/farmbench/engine/harvest.ts#combineLossFromSettings]] prices concave/fan/speed settings, [[src/farmbench/engine/harvest.ts#headerMismatchOutcome]] applies a wrong-header loss, [[src/farmbench/engine/harvest.ts#rockIngestionOutcome]] posts damage and downtime, and [[src/farmbench/engine/harvest.ts#foragePriceFactor]] pays an early-cut premium with rain haircuts. [[src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone]] scores a field series and [[src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField]] folds zoned histories into the four-season field record.

## Operation handlers

The work-order completion handlers in [[src/farmbench/engine/crop-operations.ts]] translate accepted operations into crop state changes, keeping the tool layer thin.

## Specialty post-harvest and protected cultivation

Post-harvest lines and protected structures are capital enterprises with bounded effects.

[[src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES]] publishes wash/pack, cooling and grading profiles; [[src/farmbench/engine/postharvest.ts#buildPostharvestLine]] buys a line (also a structure for NAV) and refuses a repeat kind with `ALREADY_INSTALLED`, and [[src/farmbench/engine/postharvest.ts#processHarvestLot]] charges labour from [[src/farmbench/engine/postharvest.ts#POSTHARVEST_LABOUR_CENTS_PER_MINUTE]], trims loss and upgrades the lot grade within daily capacity. A partial pass mints a collision-checked unique `*-GRADED` id and stamps a seven-day dated life. [[src/farmbench/engine/postharvest.ts#pruneProcessedDays]] caps the processed-mass map at [[src/farmbench/engine/postharvest.ts#POSTHARVEST_MAX_RETAINED_DAY_KEYS]] keys inside the seven-day age window so a busy week cannot fail the daily-totals invariant; [[src/farmbench/engine/postharvest.ts#advancePostharvestNight]] ages graded lots once past that life with a cash-neutral write-down. [[src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES]]
 publishes structure profiles; [[src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure]] installs one on a field and [[src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor]] raises field quality, while [[src/farmbench/engine/protected-cultivation.ts#frostBufferC]] buffers the nightly frost-kill temperature and [[src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight]] posts nightly energy. Multipliers such as `protectedYieldFactor` and the mycorrhizal inoculant uptake factor are clamped into the `[0,1]` `physicalQuality` channel in [[src/farmbench/engine/agronomy.ts]] and defensively in [[src/farmbench/engine/phenology.ts]], so a cropped protected field or inoculated crop cannot throw `RangeError` on the next tick. Compost nitrogen credits now move both soil N pools together via [[src/farmbench/engine/soil.ts#applyNutrientFlux]], and stored-crop shrink quantizes to safe-integer lot quantities. The grade table in [[src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS]] now covers the emitted grades, and sale paths pay settled lot value. `processHarvestLot` rejects a zero-quantity raw lot before processing and mints a positive-quantity `*-GRADED` lot that the shipped sale paths price from the grade table, so the graded-lot lifecycle is complete.

## Value-added processing

Capital processing lines turn raw lots into graded finished goods whose value decays after a dated shelf life.

[[src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES]] publishes cheese, butter, canning, freezing and curing profiles with yield, capacity, labour, energy and shelf life; [[src/farmbench/engine/value-added-processing.ts#buildProcessingLine]] posts capital and appends a NAV-bearing structure, refusing a second build of the same kind with `ALREADY_INSTALLED` before the ledger posting. [[src/farmbench/engine/value-added-processing.ts#processValueAddedBatch]] consumes a raw kg lot through [[src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity]], charges labour from [[src/farmbench/engine/value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE]], refuses a repeat on a still-live source lot with `DUPLICATE_BATCH`, and probes only the consumed lot's source herd for withdrawals. `sell_direct` and `sell_product` accept `processed_*` lots, price them from that register (caller prices are ignored), check spoilage, and post the cash/crop-sales ledger entry; `sell_direct` now guards by the resolved lot id, not the product id, so a pledged lot needs a release. `manage_livestock` collect with `unit: 'kg'` mints the gate-valid raw milk/meat lots the processor accepts. [[src/farmbench/engine/value-added-processing.ts#advanceProcessingNight]] applies one shelf-life haircut to expired lots and posts the matching cash-neutral `losses`/`inventory` write-down; it runs on owner-only farms through the shared night pass helper. Graded crop lots are priced from [[src/farmbench/engine/value-added-processing.ts#gradedLotPriceCentsPerKg]] and gated by [[src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate]]. The `build_processing_line`, `process_value_added_batch` and `get_value_added_status` tools expose the surface; status publishes the static `PROCESSING_LINES` profiles and a `redirect: ['sell_direct']` hint for produce lines.


## Harvest logistics

An optional seam records grain-cart assignment, custom harvest crews and post-harvest straw fate without replacing the scheduler.

[[src/farmbench/engine/harvest-logistics.ts#assignGrainCart]] estimates combine starvation from cart capacity, [[src/farmbench/engine/harvest-logistics.ts#bookCustomCrew]] books a priced non-overlapping window, and [[src/farmbench/engine/harvest-logistics.ts#setStrawFate]] records bale/chop/graze on the field for residue and nutrient accounting. Tools are [[src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries]] (`manage_harvest`).

## Agronomy charge settlement

[[src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges]] turns the burst-pipe and weed-control work accumulated during a tick into posted ledger debits and a single settlement total.

This is the end-of-tick cash consequence of two field hazards that are discovered mid-tick rather than priced when scheduled. Burst repairs arrive as [[src/farmbench/engine/water-rights.ts#BurstRepairRecord]] entries; when a record has no `repairCostCents` the settlement synthesises a failed outcome with `winterised: false`, `overdue: true` and `coldSnap: true` at the completed clock's day/year via [[src/farmbench/engine/water-rights.ts#burstPipeOutcome]], so an omitted cost still prices a genuine freeze failure. Records that already carry a cost are forced to `failed` with that cost, and the sum is taken by [[src/farmbench/engine/water-rights.ts#totalBurstRepairCostCents]]. [[src/farmbench/engine/ledger.ts#postLedgerEntry]] then debits `repairs` and credits `cash` for the burst total, and separately debits `crop_protection` and credits `cash` for the weed total (the sum of every `weedCharges` entry). Each posting is skipped when its list is empty, so a quiet tick never writes a zero-value entry. The returned `totalChargeCents` is the sum of both totals, letting the caller reconcile cash against the posted entries.

## Field spray efficacy and over-application

[[src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField]] grades a completed spray pass by how much over-application and overlap degraded its efficacy, returning a multiplier in `[0,1]` for that pass.

The function looks up the most recent completed `spray_field` work order for the field using `findLast`, so a newer pass supersedes an older one. With no completed spray order it returns `1` (no penalty). Otherwise it takes the base grade from [[src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier]], which accounts for hygiene and product choice, then applies a haircut of `min(0.5, max(0, overapplyPct + overlapPct))`. The haircut is capped at 50% so even a badly over-applied pass retains half of its base efficacy, and missing `overapplyPct`/`overlapPct` default to zero. This multiplier feeds crop protection alongside the drift and REI gates in [[crop-operations#Interventions]].
