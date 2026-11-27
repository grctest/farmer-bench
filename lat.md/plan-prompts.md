# Individual-entity prompts

The 210 prompts in [[plan-prompt/README.md]] audit one farm entity at a time rather than a whole strategy or an environmental force.

They cover crops, animals, land and water, infrastructure, perennial blocks, automation and energy, pests, manure, processing, finance, inputs, certifications, workers, equipment, contractors and advice sources.

Each prompt is standalone and applies the v6 current-source contract from [[agent-readiness]]: source-first evidence, seven stage gates, exact file/symbol traces, severity-ranked findings, and a separate output folder. The difference is depth. A crop prompt asks not only whether planting and harvest are exposed, but whether the best and worst ground, good and bad nutrients, good and bad weather, best and worst practices, correct and premature and overlate harvest, price by quality grade, ideal storage, rot rate under each storage condition, spoilage-to-price transmission, and unsellable-output handling are actually simulated.

## Crop entities

The 15 crop prompts cover every catalog crop including `corn_early`, the perennial forage `alfalfa`, and the terminated `cover_mix`.

They ground their checklists in [[crops]], [[crop-operations]], [[land-water]], [[weather]], and [[catalog-domains]], and trace the crop through [[src/farmbench/catalog/data/crops/corn.json]]-style catalog entries into phenology, yield, harvest moisture, quality grading, storage ageing, and sale settlement.

The `cover_mix` prompt is the boundary case: it has no price and no yield ceiling, so "harvest" means termination for biomass nitrogen and a soil-service credit rather than a sale. Contract-gated crops such as potato, sugar beet and pumpkin must prove that a missing buyer produces the documented spot fallback rather than a cash mint.

## Animal entities

The 10 animal prompts cover the nine catalog species and the separate fish-pond enterprise.

They ground their checklists in [[livestock-systems]], [[livestock]], and [[nutrient-herd-detail]], and include species-specific traps: the copper-toxicity risk from feeding cattle mineral to sheep, the broiler phase mismatch between plan and code, dairy SCC and bulk-tank temperature gates, the apiary pollination-contract seam, and the bounded aquaculture season.

Across all species the checklist asks about housing, ration components and forbidden feeds, thermal bands, health and biosecurity, breeding timing, product grading, when to sell or cull, manure, death and disposal, and the economics of the enterprise. The fish-pond prompt requires the catalog-authoritative 500¢/lb price rather than the older 180¢/lb figure.

## Land and water entities

The eight land prompts cover the six catalog parcels, the one-to-six-zone spatial model, and bounded four-season field-history memory.

They ground their checklists in [[land-water]], [[crops]], [[engine-support]], and [[scoring]], tracing `buy_land`/`sell_land`, lease notice and installment days, soil class and NAV write-downs, rotation penalties, zone commitment, and drainage interaction. Several parcel-transfers and lease helpers are documented without live callers, which the prompts require auditors to expose rather than credit.

The six water prompts cover the two catalog sources, right acquisition and feasibility, irrigation timing and energy, frost and winterisation hazards, and the tile-drainage system. They distinguish the live [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]] path from advisory `fieldWaterBudgetView`/`frostGuardActiveOn`, and require the documented frost, burst-pipe and setback gates to reach persisted field water.

## Infrastructure, perennial and automation entities

The eight infrastructure prompts cover the unprompted `INFRASTRUCTURE_ASSET_KINDS` — ditch, culvert, lane, field entrance, fence, gate, pump and generator.

They trace registration, the per-kind inspection due day, night failure, field blocking, `construct` repair, storm damage, observation and NAV, drawing on [[land-water]], [[machinery-labor]], [[scoring]], and [[environmental-systems]].

The five perennial prompts cover apple, grape, peach, cherry and the provisional one-year strawberry. [[src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor]] drives the multi-year establish → prune → thin → bear → grade → sale → removal loop; orchard ids are deliberately outside the annual crop catalog, and the tool description's age-based salvage claim is flagged against the source's undepreciated value.

The nine automation prompts cover `AUTOMATION_ASSET_PROFILES` asset by asset, and the four energy prompts cover solar, wind, the digester and the export meter. They distinguish a serviced, powered Night execution from the documented `no_execution_seam`/`AUTOMATION_RULE_ADVISORY` trap, and require notice-only camera and generator effects to be reported honestly.

## Pest, waste and processing entities

The 21 pest-family prompts cover the ten `PEST_PROFILES` entries, the four beneficial releases, the five wildlife pressures and three weed/resistance mechanisms.

They ground their checklists in [[precision-agronomy]], [[crops]], and [[compliance-trade]], and require auditors to separate the live [[src/farmbench/engine/pests.ts#advancePestPressure]] settlement path from the pure advisory `pestDegreeDayPressure`/`pestDailyGrowth`/`pestLossBand`/`projectResistanceTrajectory` helpers.

The six manure and waste prompts cover pits, lagoons, stockpiles, compost windrows, the MMP and the waste duties, tracing mass balance, setbacks and winter-spread bans through [[environmental-systems]] and [[crops]]. The six processing prompts cover the five `PROCESSING_LINES` and the postharvest lines, requiring `finishedGoodPriceCentsPerKg` and `finishedGoodSaleGate` to be the only price authority at every outlet.

## Financial, input and certification entities

The seven finance prompts cover the operating line, term loan, crop policy, option, futures, forward contract and collateral/lien gate.

They draw on [[finance]], [[information-programs]], [[events-markets]], and [[enterprise-economics]], and require covenant thresholds, margin math and `lienSaleGuard` to consume state rather than caller labels.

The eight input prompts cover N/P/K fertilizer, lime, compost, biochar, biologicals, seed and varieties, and crop protection, tracing catalog price and inventory into [[src/farmbench/engine/soil.ts#applyNutrients]] or the variety and population seams. The eight certification and program prompts cover the six catalog certifications and the FSA ARC/PLC and CRP programs, requiring auditors to flag that `fsaEligibility` is live despite stale docs and that `crpEnrollmentEffects` has no production caller.

## Worker, equipment and contractor entities

The 22 worker and stakeholder prompts cover the owner, foreman, five hireable roles, four production specialties, the original five farm-facing stakeholders, and the remaining named neighbours and lessor.

They also cover the processor, regulator and input-supplier reputation counterparties. Workers are treated strictly as working capacity; home life and off-duty time are out of scope. [[src/farmbench/engine/reputation.ts#landlordReputationKey]] and `recordCommunityReputation` are the standing seams.

The 41 equipment prompts cover the 32 catalog machines and six fixed assets plus the three distinct skid-loader attachments, tracing wear, service, breakdown, calibration, resale and NAV through [[machinery-labor]] and [[enterprise-economics]]. The 26 contractor prompts cover nine custom-hire services, six specialists, the service seams, and the two zero-fee advice sources (`neighbour_coffee` and `extension_bulletin`), which cost owner-hours and lag rather than cash.

## Audit contract and deliverables

Every prompt carries the same evidence labels, stage gates, implementation trace and severity taxonomy as [[testing-readiness]] and [[agent-readiness]].

Results are written to `entity-readiness/<category>/<entity>/` with a README index, one document per stage, `findings-and-fixes.md`, and `verification.md`; technical support and economic viability are reported separately, and a source-only audit never claims runtime success.

Missing-source citations are retained deliberately. The real implemented symbol is noted beside each absent path, and the auditor must record the absence as a finding and emphasise that the missing module or single authority should exist rather than deleting the reference. One prompt is run at a time so entity folders do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits. Prompt analysis does not modify source, tests, catalogs, configuration or the knowledge graph.
