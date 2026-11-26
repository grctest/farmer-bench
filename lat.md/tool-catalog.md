# Tool catalog

Every agent tool belongs to a domain group; this catalog lists the groups and what they cover.

Groups keep handlers and schemas near their domain while the registry assembles one ordered view. See [[tool-domains#Registry groups]] for the assembly pattern.

## Observation and memory

Observation, observability, and memory tools ground the agent before acting.

[[src/farmbench/tools/registry/observe.ts#observeToolEntries]] exposes farm and document reads, including live insurance-policy, owner-wellbeing, co-op-equity and safety status, [[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]] exposes telemetry views, and [[src/farmbench/tools/registry/memory.ts#memoryToolEntries]] manages long-term notes.

## Field and animals

Field work, work orders, housing, manure, livestock, apiary, and animal care cover production.

[[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] handles planting through harvest, [[src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries]] manages orders, and [[src/farmbench/tools/registry/housing.ts#housingToolEntries]] manages facilities. [[src/farmbench/tools/livestock/livestock.ts#livestockToolEntries]], [[src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries]], [[src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries]], [[src/farmbench/tools/registry/poultry.ts#poultryToolEntries]] and [[src/farmbench/tools/registry/predation.ts#predationToolEntries]] cover animals. Livestock mutation tools are advertised only once a herd exists, through the registry's state availability predicate. [[src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries]] exposes `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` for vertebrate crop protection; [[src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries]] exposes amendment application and status. [[src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries]] adds preventive-health scheduling, diagnostics and status.

## Money and risk

Finance, credit, filings, insurance, programs, leases, and land auctions cover capital decisions.

[[src/farmbench/tools/registry/finance.ts#financeToolEntries]] and [[src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries]] handle money, including the upcoming-obligations payable wall, while [[src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries]] handles tax filings. [[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]], [[src/farmbench/tools/registry/programs.ts#programsToolEntries]], and [[src/farmbench/tools/registry/leases.ts#leasesToolEntries]] cover risk.

## Markets and logistics

Markets, specialty channels, market channels, storage, logistics, and inputs move product and supply.

[[src/farmbench/tools/registry/markets.ts#marketsToolEntries]], [[src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries]], and [[src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries]] sell crops. `sell_product` is livestock-only: a crop product now returns a validation rejection with `redirect: ['sell_spot', 'settle_elevator']` instead of an opaque `NOT_FOUND`, and all of its accepted product aliases are normalized before settlement. [[src/farmbench/tools/registry/storage.ts#storageToolEntries]] and [[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]] move and store, including `store_root_crop` with catalog curing/storability data, and [[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]] buys inputs.

## Machinery and labor

Machinery, repair, auction, labor, payroll, and training tools keep capacity running.

[[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]], and [[src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries]] manage equipment. [[src/farmbench/tools/registry/labor.ts#laborToolEntries]], [[src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries]], and [[src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries]] manage people. [[src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries]] adds coaching, warnings, autonomy policy and performance readouts. [[src/farmbench/tools/registry/delegation.ts#delegationToolEntries]] adds supervisor hierarchy and task-review tools (`assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`).

## Info, compliance, and systems

Advice, information economy, certification, compliance, documents, events, community, water, and advanced systems complete the set.

[[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]] and [[src/farmbench/tools/registry/info-value.ts#infoValueToolEntries]] sell information. [[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]] adds the paid specialist-consult surface (vet, agronomist, nutritionist, accountant, lawyer and union rep) whose replies are advisory confidence-scored suggestions, never hidden farm truth. [[src/farmbench/tools/registry/certification.ts#certificationToolEntries]], [[src/farmbench/tools/registry/compliance.ts#complianceToolEntries]], and [[src/farmbench/tools/registry/documents.ts#documentsToolEntries]] enforce rules; [[src/farmbench/tools/registry/records.ts#recordsToolEntries]] exposes the operations logbook, and [[src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries]] adds `get_profit_levers`, a read-only list of revenue and cost-saving levers with prerequisite tools. [[src/farmbench/tools/registry/events.ts#eventsToolEntries]], [[src/farmbench/tools/registry/community.ts#communityToolEntries]], [[src/farmbench/tools/registry/water.ts#waterToolEntries]], and [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]] cover the rest. The advanced group also exposes climate history and non-scoring human-baseline records to the agent.

[[src/farmbench/tools/registry/diversification.ts#diversificationToolEntries]] adds diversified-enterprise tools (agritourism, field-to-energy conversion, digester and digestate).

## Crop and animal expansion

Post-harvest lines, protected structures, variable-rate irrigation, fertigation, wool and aquaculture tools extend the field and animal surface.

[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]] registers wash/pack, cooling, grading, greenhouse, VRI, fertigation, transplant raising/planting, shear, pond, harvest and sale tools in field_work, livestock and markets domains. [[src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries]] adds processing lines and finished-goods batches. [[src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries]] adds incident opening, response and status in the operations domain. [[src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries]] exposes orchard establishment, pruning, thinning and status; [[src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries]] exposes controls, patrols and alarms. [[src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries]] adds companion planting, cover grazing and termination; [[src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries]] adds species-gated chores. [[src/farmbench/tools/registry/imagery.ts#imageryToolEntries]] adds imagery orders and prescriptions; [[src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries]] adds whole-farm plan filing and variance. [[src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries]] adds sync protocols and embryo transfer; [[src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries]] adds easements and hunting leases.
