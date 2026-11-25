# Individual-entity prompts

The 102 prompts in [[plan-prompt/README.md]] audit one farm entity at a time — 15 crops, 10 animals, 15 worker and stakeholder roles, 38 machines and fixed assets, and 24 hireable contractors and experts — rather than a whole strategy or an environmental force.

Each prompt is standalone and applies the v6 current-source contract from [[agent-readiness]]: source-first evidence, seven stage gates, exact file/symbol traces, severity-ranked findings, and a separate output folder. The difference is depth. A crop prompt asks not only whether planting and harvest are exposed, but whether the best and worst ground, good and bad nutrients, good and bad weather, best and worst practices, correct and premature and overlate harvest, price by quality grade, ideal storage, rot rate under each storage condition, spoilage-to-price transmission, and unsellable-output handling are actually simulated.

## Crop entities

The 15 crop prompts cover every catalog crop including `corn_early`, the perennial forage `alfalfa`, and the terminated `cover_mix`. They ground their checklists in [[crops]], [[crop-operations]], [[land-water]], [[weather]], and [[catalog-domains]], and trace the crop through [[src/farmbench/catalog/data/crops/corn.json]]-style catalog entries into phenology, yield, harvest moisture, quality grading, storage ageing, and sale settlement.

The `cover_mix` prompt is the boundary case: it has no price and no yield ceiling, so "harvest" means termination for biomass nitrogen and a soil-service credit rather than a sale. Contract-gated crops such as potato, sugar beet and pumpkin must prove that a missing buyer produces the documented spot fallback rather than a cash mint.

## Animal entities

The 10 animal prompts cover the nine catalog species and the separate fish-pond enterprise. They ground their checklists in [[livestock-systems]], [[livestock]], and [[nutrient-herd-detail]], and include species-specific traps: the copper-toxicity risk from feeding cattle mineral to sheep, the broiler phase mismatch between plan and code, dairy SCC and bulk-tank temperature gates, the apiary pollination-contract seam, and the bounded aquaculture season.

Across all species the checklist asks about housing, ration components and forbidden feeds, thermal bands, health and biosecurity, breeding timing, product grading, when to sell or cull, manure, death and disposal, and the economics of the enterprise.

## Worker and stakeholder entities

The 15 worker and stakeholder prompts cover the owner, foreman, five hireable roles, four production specialties, and five farm-facing stakeholders. They draw on [[machinery-labor]], [[tools]], and [[community-welfare]] and trace hiring, skill and certification gates, fatigue and capacity, delegation and review, payroll and morale, PPE and injury, performance scoring, and failure modes such as no-shows and failed critical-work reviews.

Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. Home life, families, housing and off-duty time are explicitly out of scope, matching the implemented state model rather than the richer plan language.

## Equipment and fixed assets

The 38 equipment prompts cover all 32 catalog machines, implements and headers plus six fixed assets: grain bins and silos, root storage, the grain dryer, barn and machine shed, fuel and water systems, and the greenhouse. They ground their checklists in [[machinery-labor]], [[tool-domains]], and [[enterprise-economics]] and exercise wear, service intervals, breakdown and repair, cold starts and lay-up, calibration, field conditions and settings, resale and auction, and the storage-quality interactions that determine sale value.

The prompts deliberately distinguish registered tools from helpers, and ask whether a setting or maintenance action changes persisted machine condition, work-order capacity, lot quality and NAV rather than only publishing a notice.

## Contractors and experts

The 24 contractor and expert prompts cover nine custom-hire services, six paid specialists, pollination contracts, the lender, the insurance adjuster, certification and field inspectors, the residue lab, and four advice sources. They draw on [[machinery-labor]], [[information-programs]], [[compliance-trade]], and [[community-welfare]] and test capacity curves, peak-season booking, lead times, reputation, cancellation penalties, enabling-tool gates, conflict-of-interest disclosures, and settlement through the ledger.

Several prompts target documented-but-advisory seams: there is no named lender or inspector person in the catalog, several custom-hire services only record a result rather than changing field state, and inspection is a seeded draw against filed evidence rather than a hirable agent.

## Audit contract and deliverables

Every prompt carries the same evidence labels, stage gates, implementation trace and severity taxonomy as [[testing-readiness]] and [[agent-readiness]]. Results are written to `entity-readiness/<category>/<entity>/` with a README index, one document per stage, `findings-and-fixes.md`, and `verification.md`; technical support and economic viability are reported separately, and a source-only audit never claims runtime success.

One prompt is run at a time so entity folders do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits. Prompt analysis does not modify source, tests, catalogs, configuration or the knowledge graph.
