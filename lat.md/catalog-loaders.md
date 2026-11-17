# Catalog loaders

Each catalog domain has a loader and a parser that validate JSON before it reaches the engine.

This page covers loaders not grouped elsewhere; see [[catalog-domains]] for schemas, products, and operations data. Every loader normalizes into the hashed bundle from [[catalog#Catalog bundle]].

## Animals, apiary, genetics

Animal, apiary, and genetics catalogs define species, colonies, and breeding data.

[[src/farmbench/catalog/animals.ts#loadAnimalCatalog]] and [[src/farmbench/catalog/apiary.ts#loadApiaryCatalog]] load livestock and apiary definitions. [[src/farmbench/catalog/genetics.ts#loadGeneticsCatalog]] loads genetics data, with parsers rejecting malformed rows.

## Calendar, crops, varieties

Calendar checkpoints, crop definitions, and variety choices drive agronomic timing.

[[src/farmbench/catalog/calendar.ts#loadCalendarCatalog]] loads calendar checkpoints and [[src/farmbench/catalog/crops.ts#loadCropCatalog]] loads crops. [[src/farmbench/catalog/crops.ts#assertCanonicalGddUnits]] rejects unit-ambiguous GDD rows before schema validation so storage stays canonical Celsius-days. [[src/farmbench/catalog/varieties.ts#loadVarietyCatalog]] loads varieties, and [[src/farmbench/catalog/crops.ts#findCropDefinition]] resolves a crop by id. [[src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS]] and [[src/farmbench/catalog/crops.ts#cropCalendarWindow]] classify specialty crops and planting windows, while [[src/farmbench/catalog/varieties.ts#varietiesForCropFromCatalog]] and [[src/farmbench/catalog/varieties.ts#selectStripTrialVarieties]] choose varieties and strip-trial pairs; [[src/farmbench/catalog/varieties.ts#rankCatalogVarieties]] orders them by maturity.

## Economics and events

Economics tables set cost and revenue baselines; events define hazards.

[[src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre]] and [[src/farmbench/catalog/economics.ts#seedCostCentsPerAcre]] derive crop economics. [[src/farmbench/catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE]] floors missing seed costs at a share of gross revenue, and [[src/farmbench/catalog/economics.ts#cropEconomicIndicators]] plus [[src/farmbench/catalog/economics.ts#provenanceGaps]] report gross-margin indicators and data gaps. [[src/farmbench/catalog/events.ts#loadEventsCatalog]] loads events, and [[src/farmbench/catalog/events.ts#totalAnnualHazard]] sums hazard rates.

## Community and competitors

Community and competitor catalogs define neighbours and NPC farms.

[[src/farmbench/catalog/community.ts#loadCommunityCatalog]] loads neighbours, and [[src/farmbench/catalog/competitors.ts#loadCompetitorCatalog]] loads competitor definitions. Both feed the systems wired in [[events-markets#Supply shocks and competitors]].

## Chains, parcels, and zones

Lifecycle chains, parcels, and management zones define structural land data.

[[src/farmbench/catalog/chains.ts#loadChainsCatalog]] loads lifecycle chains, and [[src/farmbench/catalog/parcels.ts#STARTING_LEASED_ACRES]] sets initial land. [[src/farmbench/catalog/management-zones.ts#loadManagementZoneCatalog]] loads zone templates.

## Certifications and supply shocks

Certification programs and supply shocks add compliance rules and input risk.

[[src/farmbench/catalog/certifications.ts#loadCertificationCatalog]] loads programs, while [[src/farmbench/catalog/supply-shocks.ts#loadSupplyShockCatalog]] loads shock definitions. [[src/farmbench/catalog/ecosystem-markets.ts#loadEcosystemMarketCatalog]] and [[src/farmbench/catalog/human-baselines.ts#loadHumanBaselineCatalog]] complete the remaining data domains.
