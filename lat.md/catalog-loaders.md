# Catalog loaders

Each catalog domain has a loader and a parser that validate JSON before it reaches the engine.

This page covers loaders not grouped elsewhere; see [[catalog-domains]] for schemas, products, and operations data. Every loader normalizes into the hashed bundle from [[catalog#Catalog bundle]].

Each loader follows the same two-step pattern: a `load*` function reads a fixed JSON path with `Bun.file`, then a `parse*` function runs the TypeBox schema through [[src/farmbench/catalog/validate.ts#validateCatalogValue]] and applies loader-specific checks such as unique ids, coherent windows, and known references. [[src/farmbench/catalog/loader.ts#loadCatalogBundle]] runs all loaders in one `Promise.all`, and [[src/farmbench/catalog/loader.ts#buildCatalogBundle]] then checks cross-catalog references, so a catalog that passes its own loader can still fail assembly. See [[catalog-domains#Schema and validation]] for the schema layer. Loaders hold no mutable state beyond that one bundle cache: reads go through `Bun.file` in a `Promise.all`, and each parser returns a fresh typed object, so [[src/farmbench/catalog/loader.ts#clearCatalogCache]] is the only reset hook and exists for tests that rewrite JSON on disk.

## Animals, apiary, genetics

Animal, apiary, and genetics catalogs define species, colonies, and breeding data.

[[src/farmbench/catalog/animals.ts#loadAnimalCatalog]] and [[src/farmbench/catalog/apiary.ts#loadApiaryCatalog]] load livestock and apiary definitions. [[src/farmbench/catalog/genetics.ts#loadGeneticsCatalog]] loads genetics data, with parsers rejecting malformed rows.

[[src/farmbench/catalog/animals.ts#parseAnimalCatalog]] rejects duplicate animal ids and duplicate manure-facility ids, and requires every facility's `species_id` to name an animal in the same file, so a facility cannot point at a species the engine never allocates. [[src/farmbench/catalog/apiary.ts#parseApiaryCatalog]] is schema-only and reads a single `apiary.json`. [[src/farmbench/catalog/genetics.ts#parseGeneticsCatalog]] also validates one file, but bundle assembly adds a genetics-to-animal reference check on each `reference_animals[].species_id`. Animal ids are a closed union (`ANIMAL_IDS` in `schemas.ts`), so a new species needs a schema change as well as a JSON row. The apiary catalog carries `max_colonies` and `hive_value_cents`, which gate `manage_bees establish`; genetics rows supply placeholder EPD and inbreeding values that the provisional register flags as unverified. All three loaders run in the bundle's parallel fan-out, so a malformed row rejects the run before any opening state is built. See [[livestock-systems#Genetics and breeding]].

## Calendar, crops, varieties

Calendar checkpoints, crop definitions, and variety choices drive agronomic timing.

[[src/farmbench/catalog/calendar.ts#loadCalendarCatalog]] loads calendar checkpoints and [[src/farmbench/catalog/crops.ts#loadCropCatalog]] loads crops. [[src/farmbench/catalog/crops.ts#assertCanonicalGddUnits]] rejects unit-ambiguous GDD rows before schema validation so storage stays canonical Celsius-days. [[src/farmbench/catalog/varieties.ts#loadVarietyCatalog]] loads varieties, and [[src/farmbench/catalog/crops.ts#findCropDefinition]] resolves a crop by id. [[src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS]] and [[src/farmbench/catalog/crops.ts#cropCalendarWindow]] classify specialty crops and planting windows, while [[src/farmbench/catalog/varieties.ts#varietiesForCropFromCatalog]] and [[src/farmbench/catalog/varieties.ts#selectStripTrialVarieties]] choose varieties and strip-trial pairs; [[src/farmbench/catalog/varieties.ts#rankCatalogVarieties]] orders them by maturity.

[[src/farmbench/catalog/calendar.ts#parseCalendarCatalog]] requires `schema_version: 1`, unique checkpoint ids, and that each declared `run_day` matches its calendar date via `runDayFromCalendarDate`; ranges must end after they start. `loadCropCatalog` reads one JSON per crop and requires the filename to equal its `id`; [[src/farmbench/catalog/crops.ts#parseCropCatalog]] then enforces `upper_c > base_c`, validates planting and optimal windows, and asserts seed populations at load time so an unplantable rate never reaches a work order. Fahrenheit degree-days must be converted by scaling with 1.8, never by adding 32. `selectStripTrialVarieties` keeps the purchased seed SKU as the treatment arm so a public trial record retains what the agent actually bought, falling back to the catalog's control/treatment pair. See [[crops#Crop development]].

## Economics and events

Economics tables set cost and revenue baselines; events define hazards.

[[src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre]] and [[src/farmbench/catalog/economics.ts#seedCostCentsPerAcre]] derive crop economics. [[src/farmbench/catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE]] floors missing seed costs at a share of gross revenue, and [[src/farmbench/catalog/economics.ts#cropEconomicIndicators]] plus [[src/farmbench/catalog/economics.ts#provenanceGaps]] report gross-margin indicators and data gaps. [[src/farmbench/catalog/events.ts#loadEventsCatalog]] loads events, and [[src/farmbench/catalog/events.ts#totalAnnualHazard]] sums hazard rates.

`FLOOR_PRICED_SEED_COST_SHARE` is 0.1 (10% of gross revenue): a per-seed SKU priced at the one-cent ledger floor would otherwise dominate the margin table, so the same provisional share is used by both the catalog lint and the live planting estimate. The indicators include gross margin, break-even yield, seed-cost share, and machine hours per hectare, while `provenanceGaps` lists fields still tagged `estimate` or low confidence. [[src/farmbench/catalog/events.ts#parseEventsCatalog]] enforces unique ids, annual probabilities in `[0,1]`, at least one affected system drawn from [[src/farmbench/catalog/events.ts#KNOWN_EVENT_SYSTEMS]], and a non-empty catalog. `totalAnnualHazard` just sums those rates (about 2.49/year in the provisional register) — a reporting figure, not a normalized probability distribution. `grossRevenueCentsPerAcre` returns `null` when the yield unit does not match the base-price unit, so an unpriceable crop is reported as missing rather than silently mispriced.

## Community and competitors

Community and competitor catalogs define neighbours and NPC farms.

[[src/farmbench/catalog/community.ts#loadCommunityCatalog]] loads neighbours, and [[src/farmbench/catalog/competitors.ts#loadCompetitorCatalog]] loads competitor definitions. Both feed the systems wired in [[events-markets#Supply shocks and competitors]].

[[src/farmbench/catalog/community.ts#parseCommunityCatalog]] requires at least one neighbour with a non-empty name and unique id, and landlord ids must not collide with neighbour ids, so two parties can never be addressed by the same key. [[src/farmbench/catalog/competitors.ts#parseCompetitorCatalog]] enforces unique competitor ids; bundle assembly further resolves each competitor's `crop_ids` and `starting_parcel_ids` against the crop and parcel catalogs. Both tables are optional in [[src/farmbench/catalog/loader.ts#CatalogBundle]] so older callers remain valid, which means an engine path that assumes competitors exist must handle the undefined case. Landlords share the neighbour catalog so lease transactions and standing updates resolve against one identity space. Competitor rows carry starting economics and contractor capacity consumed by the NPC arena; those are provisional model assumptions in the register, not calibrated external data. A neighbour's optional `crop_id` is also resolved against `CROP_IDS` at bundle assembly, so standing and auction behaviour cannot target a crop that does not exist.

## Chains, parcels, and zones

Lifecycle chains, parcels, and management zones define structural land data.

[[src/farmbench/catalog/chains.ts#loadChainsCatalog]] loads lifecycle chains, and [[src/farmbench/catalog/parcels.ts#STARTING_LEASED_ACRES]] sets initial land. [[src/farmbench/catalog/management-zones.ts#loadManagementZoneCatalog]] loads zone templates.

[[src/farmbench/catalog/chains.ts#parseChainsCatalog]] requires `schema_version: 1`, at least one chain with season days in 1..365 and at least one duty, and rejects duplicate chain ids and duplicate duty ids within a chain — chain audit walks those ids, so ambiguity would make evidence references unreliable. [[src/farmbench/catalog/parcels.ts#parseParcelCatalog]] enforces that parcels flagged `starting_lease` sum to exactly 40 acres and carry an annual rent; allowed soil classes are the closed set A+, A, B+, B, C. [[src/farmbench/catalog/management-zones.ts#parseManagementZoneCatalog]] rejects duplicate template ids and inverted slope bounds, and bundle assembly bounds `yield_potential_pct` to 0..200. These templates are zone defaults, not per-field truth: a field must commit a sampled plan through the engine's single atomic zone writer, and [[src/farmbench/catalog/parcels.ts#totalParcelAcres]] can sum all parcels or just the starting lease, which is how the 40-acre invariant is checked independently of later purchases. See [[spatial-realism#Field zones]].

## Certifications and supply shocks

Certification programs and supply shocks add compliance rules and input risk.

[[src/farmbench/catalog/certifications.ts#loadCertificationCatalog]] loads programs, while [[src/farmbench/catalog/supply-shocks.ts#loadSupplyShockCatalog]] loads shock definitions. [[src/farmbench/catalog/ecosystem-markets.ts#loadEcosystemMarketCatalog]] and [[src/farmbench/catalog/human-baselines.ts#loadHumanBaselineCatalog]] complete the remaining data domains.

[[src/farmbench/catalog/certifications.ts#parseCertificationCatalog]] rejects duplicate program ids and crop ids outside `CROP_IDS` (the `*` wildcard means all crops); the three-year `organic` transition that limits a 365-day run is carried in this data. [[src/farmbench/catalog/supply-shocks.ts#parseSupplyShockCatalog]] rejects duplicate shock ids and inverted duration windows, and bundle assembly further requires each `affected_product_categories` value to exist in the product catalog so a shock cannot target a category no product belongs to. The ecosystem-market and human-baseline parsers each enforce unique ids for programs and cohorts. Certification crop ids use `*` as an all-crops wildcard, while supply shocks reference product *categories* rather than SKUs, so a new product inherits its category's shocks without a catalog edit. Both tables are optional in the bundle for backwards compatibility. Ecosystem-market programs must reference eligible crops in `CROP_IDS`, rechecked at bundle assembly. See [[compliance-trade#Certifications]] and [[events-markets#Supply shocks and competitors]].
