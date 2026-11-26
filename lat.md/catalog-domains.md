# Catalog domains

Each domain ships versioned JSON with schema validation, cross-reference checks, and a source register.

Catalogs are the project's data contract: every balance number and price ultimately comes from here. See [[catalog#Catalog bundle]] for assembly and [[validity#Calibration and performance]] for calibration.

## Schema and validation

TypeBox schemas declare shapes, and Ajv validates loaded JSON before use.

[[src/farmbench/catalog/schemas.ts#CROP_IDS]] fixes supported crops as a closed union, and [[src/farmbench/catalog/schemas.ts#CropCatalogSchema]] types crop data. [[src/farmbench/catalog/validate.ts#validateCatalogValue]] validates values with [[src/farmbench/catalog/validate.ts#sharedAjv]] before they reach the engine.

## Registers and realism data

Provisional estimates and source records make modeling assumptions auditable.

[[src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER]] tags uncalibrated values and [[src/farmbench/catalog/provisional.ts#assertProvisionalCoverage]] enforces coverage. [[src/farmbench/catalog/source-register.ts#SOURCE_REGISTER]] cites sources, and [[src/farmbench/catalog/source-register.ts#assertSourceRegister]] rejects unsourced constants. [[src/farmbench/catalog/realism.ts#loadRealismCatalogs]] loads realism data.

## Products, markets, and finance

Input products, market pricing, finance terms, and land auctions are catalog-driven.

[[src/farmbench/catalog/products.ts#ProductCatalogSchema]] types input products, while [[src/farmbench/catalog/markets.ts#loadMarketCatalog]], [[src/farmbench/catalog/finance.ts#loadFinanceCatalog]], and [[src/farmbench/catalog/land-auctions.ts#loadLandAuctionCatalog]] load their domains.

## Water, sensors, and contracts

Water sources, sensors, negotiation terms, and options each carry their own catalog.

[[src/farmbench/catalog/water.ts#selectWaterSource]] picks a source by capacity and cost; [[src/farmbench/catalog/water.ts#waterSourceDroughtAvailability]] and [[src/farmbench/catalog/water.ts#waterSourceReliableFlowLpm]] apply drought cutoffs and reliable-flow math behind that choice. [[src/farmbench/catalog/sensors.ts#loadSensorCatalog]] loads hardware. [[src/farmbench/catalog/negotiation.ts#loadNegotiationCatalog]] and [[src/farmbench/catalog/options.ts#loadOptionsCatalog]] cover contracting and options.

## Operations catalogs

Equipment, grain handling, labor, seed populations, zones, and run modes complete the set.

[[src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS]] lists machine operations and [[src/farmbench/catalog/grain-handling.ts#GrainHandlingCatalogSchema]] types storage profiles. [[src/farmbench/catalog/labour.ts#loadLabourMarketCatalog]] loads labor data, [[src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre]] derives seeding, and [[src/farmbench/catalog/run-modes.ts#loadRunModesCatalog]] loads run modes. Grain-handling catalog data describes storage profiles rather than settlement authority: the grade-haircut table published in `elevator.ts` is a legacy lookup, while the live grade discount is [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] as documented in [[marketing-channels#Elevator and freight]]. The advisory [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]] calculator and [[src/farmbench/engine/elevator.ts#harvestIntakeCeiling]] ceiling are published helpers with no internal caller, so catalog grain profiles neither price a load nor gate harvest-order activation.
