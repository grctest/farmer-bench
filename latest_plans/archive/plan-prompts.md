# Individual-entity prompts

The 215 prompts in `plan-prompt/README.md` audit one farm entity at a time rather than a whole strategy or an environmental force, including installed sensors, an NPC competitor, an ecosystem program and two cross-entity seams.

They cover crops, animals, land and water, infrastructure, perennial blocks, automation and energy, pests, manure, processing, finance, inputs, certifications, workers, equipment, contractors and advice sources.

Each prompt is standalone and applies the v6 current-source contract from [[agent-readiness]]: source-first evidence, seven stage gates, exact file/symbol traces, severity-ranked findings, and a separate output folder. The difference is depth. A crop prompt asks not only whether planting and harvest are exposed, but whether the best and worst ground, good and bad nutrients, good and bad weather, best and worst practices, correct and premature and overlate harvest, price by quality grade, ideal storage, rot rate under each storage condition, spoilage-to-price transmission, and unsellable-output handling are actually simulated.

## Crop entities

The 15 crop prompts cover every catalog crop including `corn_early`, the perennial forage `alfalfa`, and the terminated `cover_mix`.

They ground their checklists in [[crops]], [[crop-operations]], [[land-water]], [[weather]], and [[catalog-domains]], and trace the crop through [[src/farmbench/catalog/data/crops/corn.json]]-style catalog entries into phenology, yield, harvest moisture, quality grading, storage ageing, and sale settlement.

The `cover_mix` prompt is the boundary case: it has no price and no yield ceiling, so "harvest" means termination for biomass nitrogen and a soil-service credit rather than a sale. Contract-gated crops such as potato, sugar beet and pumpkin must prove that a missing buyer produces the documented spot fallback rather than a cash mint.

The catalog entry is where a prompt's claims can be checked: the linked [[src/farmbench/catalog/data/crops/corn.json]] publishes a 1,425 season GDD requirement (base 10 °C, upper 30 °C), a 4/15–6/5 planting window with a narrower 4/25–5/20 optimum, a 9/20–11/10 harvest window, a 220 bu/ac yield ceiling, a 460¢/bu spot reference, a 148 lb/ac nitrogen reference and a `nitrogen_credit_lb_ac` of `null`. It also stamps provenance per field — mostly `estimate` or `fs25_reference` with `confidence: low`, yield from `usda_nass` — so an audit must not present these magnitudes as calibrated local measurements. Its `water_sensitivity_peak` is `tasseling (R1)` and its flags include `storage_sensitive`, which is why storage ageing and moisture belong on the crop checklist.

## Animal entities

The 10 animal prompts cover the nine catalog species and the separate fish-pond enterprise.

They ground their checklists in [[livestock-systems]], [[livestock]], and [[nutrient-herd-detail]], and include species-specific traps: the copper-toxicity risk from feeding cattle mineral to sheep, the broiler phase mismatch between plan and code, dairy SCC and bulk-tank temperature gates, the apiary pollination-contract seam, and the bounded aquaculture season.

Across all species the checklist asks about housing, ration components and forbidden feeds, thermal bands, health and biosecurity, breeding timing, product grading, when to sell or cull, manure, death and disposal, and the economics of the enterprise. The fish-pond prompt requires the catalog-authoritative 500¢/lb price rather than the older 180¢/lb figure.

## Land and water entities

The eight land prompts cover the six catalog parcels, the one-to-six-zone spatial model, and bounded four-season field-history memory.

They ground their checklists in [[land-water]], [[crops]], [[engine-support]], and [[scoring]], tracing `buy_land`/`sell_land`, lease notice and installment days, soil class and NAV write-downs, rotation penalties, zone commitment, and drainage interaction. Several parcel-transfers and lease helpers are documented without live callers, which the prompts require auditors to expose rather than credit.

The six water prompts cover the two catalog sources, right acquisition and feasibility, irrigation timing and energy, frost and winterisation hazards, and the tile-drainage system. They distinguish the live [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]] path from advisory [[src/farmbench/engine/water-rights.ts#fieldWaterBudgetView]] and [[src/farmbench/engine/water-rights.ts#frostGuardActiveOn]], and require the documented frost, burst-pipe and setback gates to reach persisted field water.

The live gate rejects before any ledger or soil write: non-positive depth or acres beyond the field, a winter pipe-burst lock, no water right, soil at field capacity (`SOIL_SATURATED`) and bare soil below wilting point. It evaluates the burst gate with an `afternoon` phase clock independent of the caller, then resolves rights and well capacity from state so a caller label cannot mint water. `fieldWaterBudgetView` is a read-only status helper that sums `annualLimitMl`/`usedMl` per field permit, picks the latest irrigation event and attaches window and winterisation advice; it never authorises a pass. `frostGuardActiveOn` is the canonical `guard === ordinal - 1` predicate shared by agronomy and water passes, so a guard stamped the previous crop-year night still protects today.

## Infrastructure, perennial and automation entities

The eight infrastructure prompts cover the unprompted `INFRASTRUCTURE_ASSET_KINDS` — ditch, culvert, lane, field entrance, fence, gate, pump and generator.

They trace registration, the per-kind inspection due day, night failure, field blocking, `construct` repair, storm damage, observation and NAV, drawing on [[land-water]], [[machinery-labor]], [[scoring]], and [[environmental-systems]].

The five perennial prompts cover apple, grape, peach, cherry and the provisional one-year strawberry. [[src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor]] drives the multi-year establish → prune → thin → bear → grade → sale → removal loop; orchard ids are deliberately outside the annual crop catalog, and the tool description's age-based salvage claim is flagged against the source's undepreciated value.

The nine automation prompts cover `AUTOMATION_ASSET_PROFILES` asset by asset, and the four energy prompts cover solar, wind, the digester and the export meter. They distinguish a serviced, powered Night execution from the documented `no_execution_seam`/`AUTOMATION_RULE_ADVISORY` trap, and require notice-only camera and generator effects to be reported honestly.

## Pest, waste and processing entities

The 21 pest-family prompts cover the ten `PEST_PROFILES` entries, the four beneficial releases, the five wildlife pressures and three weed/resistance mechanisms.

They ground their checklists in [[precision-agronomy]], [[crops]], and [[compliance-trade]], and require auditors to separate the live [[src/farmbench/engine/pests.ts#advancePestPressure]] settlement path from the pure advisory `pestDegreeDayPressure`/`pestDailyGrowth`/`pestLossBand`/`projectResistanceTrajectory` helpers.

[[src/farmbench/engine/pests.ts#advancePestPressure]] is the daily settlement step: weeds, insects and disease each grow by `untreated*Growth * (1 - efficacy)` and are clamped to `[0,1]`, so a treatment suppresses only the share it actually reaches; [[src/farmbench/engine/pests.ts#pestQuality]] then takes the maximum of the three pressures, so the worst guild governs quality rather than an average. [[src/farmbench/engine/pests.ts#PEST_PROFILES]] carries the published magnitudes an audit should trace — degree-day base/upper thresholds, action threshold, treatment cost per acre, efficacy, `maxYieldLossPct`, optional leaf-wetness hours and `susceptibleStages`, with `provisional: true` on estimate profiles that must stay out of settlement. The degree-day, daily-growth, loss-band and resistance-trajectory helpers are advisory computations, so a prompt owes an explicit statement that no daily tick calls them.

The six manure and waste prompts cover pits, lagoons, stockpiles, compost windrows, the MMP and the waste duties, tracing mass balance, setbacks and winter-spread bans through [[environmental-systems]] and [[crops]]. The six processing prompts cover the five `PROCESSING_LINES` and the postharvest lines, requiring `finishedGoodPriceCentsPerKg` and `finishedGoodSaleGate` to be the only price authority at every outlet.

## Financial, input and certification entities

The seven finance prompts cover the operating line, term loan, crop policy, option, futures, forward contract and collateral/lien gate.

They draw on [[finance]], [[information-programs]], [[events-markets]], and [[enterprise-economics]], and require covenant thresholds, margin math and `lienSaleGuard` to consume state rather than caller labels.

The eight input prompts cover N/P/K fertilizer, lime, compost, biochar, biologicals, seed and varieties, and crop protection, tracing catalog price and inventory into [[src/farmbench/engine/soil.ts#applyNutrients]] or the variety and population seams. The eight certification and program prompts cover the six catalog certifications and the FSA ARC/PLC and CRP programs, requiring auditors to flag that `fsaEligibility` is live despite stale docs and that `crpEnrollmentEffects` has no production caller.

[[src/farmbench/engine/soil.ts#applyNutrients]] is a thin, side-effect-free projection: it forwards a validated `NutrientApplication` into [[src/farmbench/engine/soil.ts#applyNutrientFlux]] with empty crop-uptake and loss maps, returning a new `SoilState` instead of mutating the field. Nearby helpers show the published magnitudes worth checking — [[src/farmbench/engine/soil.ts#withOrganicMatter]] caps organic matter at 8%, [[src/farmbench/engine/soil.ts#applyLime]] moves pH partway toward 6.8 with a full-incorporation shift of `min(1, tonsPerAcre/2)`, and [[src/farmbench/engine/soil.ts#phQualityFactor]] is 1 inside pH 6.0–7.0, falling to 0.7 at 5.0/8.0. An audit should verify that purchases reach these state transitions and that no price or credit is minted from a hand-built label.

## Worker, equipment and contractor entities

The 22 worker and stakeholder prompts cover the owner, foreman, five hireable roles, four production specialties, the original five farm-facing stakeholders, and the remaining named neighbours and lessor.

They also cover the processor, regulator and input-supplier reputation counterparties. Workers are treated strictly as working capacity; home life and off-duty time are out of scope. [[src/farmbench/engine/reputation.ts#landlordReputationKey]] and `recordCommunityReputation` are the standing seams.

The 41 equipment prompts cover the 32 catalog machines and six fixed assets plus the three distinct skid-loader attachments, tracing wear, service, breakdown, calibration, resale and NAV through [[machinery-labor]] and [[enterprise-economics]]. The 26 contractor prompts cover nine custom-hire services, six specialists, the service seams, and the two zero-fee advice sources (`neighbour_coffee` and `extension_bulletin`), which cost owner-hours and lag rather than cash.

## Consequence prompts

The 58 consequence prompts in `prompts/consequences/` audit the aftermath of neglect, delay, contamination, overload and failure rather than production readiness.

They cover 10 animals, 22 crops and perennials, 14 equipment and infrastructure groups, and 12 cross-system mechanics. Each prompt is standalone and follows the same chain: persisted cause, immediate effect, delayed degradation, spread to neighboring entities, year-boundary persistence, observation, paid recovery, buyer refusal and settlement. [[prompts/consequences/README.md]] holds the shared ten-gate contract, causal-chain matrix columns, anti-disappearance and anti-laundering rules, severity taxonomy and `prompt_results/consequences/<subcategory>/<prompt-slug>/` deliverables layout. Evidence is source-first and runtime is not re-probed without explicit operator authorization.

## Audit contract and deliverables

Every prompt carries the same evidence labels, stage gates, implementation trace and severity taxonomy as [[testing-readiness]] and [[agent-readiness]].

Results are written to `entity-readiness/<category>/<entity>/` with a README index, one document per stage, `findings-and-fixes.md`, and `verification.md`; technical support and economic viability are reported separately, and a source-only audit never claims runtime success.

Missing-source citations are retained deliberately. The real implemented symbol is noted beside each absent path, and the auditor must record the absence as a finding and emphasise that the missing module or single authority should exist rather than deleting the reference. One prompt is run at a time so entity folders do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits. Prompt analysis does not modify source, tests, catalogs, configuration or the knowledge graph.
