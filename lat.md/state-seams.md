# State seams

Extended farm state is split into owned seam modules re-exported by one hub.

Each seam owns one domain shape so adding optional enterprises never touches the core. See [[state-model#Core and extensions]] for how seams are assembled and [[invariants]] for validation.

## Field and records

Field, record, sensing, storage, and finance seams hold the daily operational state.

[[src/farmbench/engine/state/field-state.ts]] defines field, crop-stand, and soil state, including the optional field-local [[src/farmbench/engine/state/field-state.ts#WildlifeFieldState]] seam of bounded control and scouting records, plus the optional [[src/farmbench/engine/state/field-state.ts#AmendmentRecord]] list of soil amendments. [[src/farmbench/engine/state/record-state.ts]] holds events, notices, programs, evidence, and scheduled items. [[src/farmbench/engine/state/sensing-state.ts]] holds forecasts, sensors, marketing plans, trials, and harvest logs, while [[src/farmbench/engine/state/storage-state.ts]] and [[src/farmbench/engine/state/finance-state.ts]] hold inventory, structures, and financial state.

## Herds, community, and compliance

Animal care, community, compliance, land auctions, and water live in their own seams.

[[src/farmbench/engine/state/herd-care-state.ts]] holds care ledgers and health episodes. [[src/farmbench/engine/state/community-state.ts]] holds neighbours, reputation, and counterparties, and [[src/farmbench/engine/state/compliance-state.ts]] holds certifications and violations. [[src/farmbench/engine/state/land-auction-state.ts]] and [[src/farmbench/engine/state/water-state.ts]] cover land auctions and water infrastructure. Daily hazardous owner actions are held in the bounded `ownerExposure` seam declared by [[src/farmbench/engine/owner-exposure.ts]]; task tickets use only `accepted|done|verified|failed|refused` lifecycle statuses, standing worker managers live on the worker seam as `managerId`, alongside the bounded rolling performance, coaching and autonomy fields of [[src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState]]. The optional `operationsLog` seam from [[src/farmbench/engine/operations-log.ts]] holds dated operator records, while [[src/farmbench/engine/emergency-response.ts]], [[src/farmbench/engine/value-added-processing.ts]] and [[src/farmbench/engine/farm-security.ts]] add optional incident, value-added and security seams, joined by [[src/farmbench/engine/farm-plan.ts]] and [[src/farmbench/engine/imagery.ts]] for plans and imagery readings, joined by [[src/farmbench/engine/land-enterprises.ts]] for land enrollments. The field seam also carries [[src/farmbench/engine/state/field-state.ts#IntercropState]], and the herd seam carries [[src/farmbench/engine/state/herd-state.ts#SpeciesDetailState]] and [[src/farmbench/engine/state/herd-state.ts#AdvancedReproductionState]].

## Manure and advanced systems

Manure records and opt-in advanced enterprises are isolated seams.

[[src/farmbench/engine/state/manure-state.ts]] holds application records, facility state, and nutrient plans. [[src/farmbench/engine/state/advanced-systems-state.ts]] holds climate, competitors, delegation, ecosystem, genetics, negotiation, options, run config, and supply-shock state. [[src/farmbench/engine/state/foundation-seams.ts]] holds foundation-level bounds and enums shared across seams: [[src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS]], [[src/farmbench/engine/state/foundation-seams.ts#MACHINE_PHYSICS_BOUNDS]], [[src/farmbench/engine/state/foundation-seams.ts#SPRAYER_BOUNDS]], and [[src/farmbench/engine/state/foundation-seams.ts#COMBINE_BOUNDS]] pin numeric ranges, while [[src/farmbench/engine/state/foundation-seams.ts#QUALITY_GRADES]], [[src/farmbench/engine/state/foundation-seams.ts#FEED_PHASES]], and [[src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS]] fix the closed vocabularies those seams use.

## Realism contracts

Realism types are defined separately so standard code never imports raster structures.

[[src/farmbench/engine/state/realism-contracts.ts]] declares zones, grid references, coverage masks, cohorts, and individual animals. These shapes are only present when a realism run populates them, keeping standard state lean.

## Catalog references

State is forbidden from embedding catalog objects, so a catalog edit cannot silently change a stored run.

[[src/farmbench/engine/state/catalog-reference.ts#collectObjectReferences]] walks state values by object identity, and [[src/farmbench/engine/state/catalog-reference.ts#sharedCatalogReferences]] finds objects shared with a loaded bundle. [[src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences]] is the reachability guard that rejects state pointing into catalog data; catalog identity is bound to a run by the hashed bundle from [[catalog#Catalog bundle]] instead.

Installed automation assets live in the `automationAssets` seam declared by [[src/farmbench/engine/automation-assets.ts]]; grid/generator state is the `power` seam from [[src/farmbench/engine/power-system.ts]]; employment filings and PPE stock are the `labourCompliance` seam from [[src/farmbench/engine/labour-compliance.ts]].
