# Core proposal 09 - Full engine-change inventory

> Appendix: every engine-change item from the triage, grouped by module, with no narrative.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> 603 items across 38 modules.

Column meanings: **Sub** is the sub-type (`rules-model`, `settlement-nav`, `persistence-lineage`,
`scheduler-night`, `tool-contract`, `compliance`); **Conf** is how confidently the module was
attributed from the bullet text (`low` = fallback to the report's domain, re-hunt in the session);
**Reports** is the number of reports that raised the item and the first two names.

## finance (58)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B005 | settlement-nav | medium | 4 (processing-02-butter-line, processing-03-canning-line +2) | Sale gates, lien checks and NAV. |
| B012 | settlement-nav | medium | 2 (equipment-06-combine-class9, equipment-08-second-grain-truck) | Auction and lien settlement are core. |
| B1017 | settlement-nav | medium | 1 (44-negotiated-sale-farmer) | Receivable risk and buyer default depend on the contract and reputation models. |
| B1049 | rules-model | medium | 1 (52-land-auction-farmer) | Financing options depend on the lender system. |
| B1089 | settlement-nav | medium | 1 (62-flower-specialty-contract-farmer) | Delivery scheduling and receivable posting are engine systems. |
| B1122 | settlement-nav | medium | 1 (71-warehouse-receipt-collateral-farmer) | Warehouse receipt issuance and lien state are engine/state rules. |
| B1123 | settlement-nav | medium | 1 (71-warehouse-receipt-collateral-farmer) | Whether the lien is hard-blocking or memo-only is a core enforcement decision; the player-facing requirement is that a pledged lot cannot settle. |
| B1124 | rules-model | medium | 1 (71-warehouse-receipt-collateral-farmer) | The operating-line due day and review package are lender rules. |
| B1127 | settlement-nav | medium | 1 (72-deferred-payment-fee-farmer) | Receivable booking and Night collection are finance-system rules. |
| B156 | rules-model | high | 1 (contractors-13-accountant) | Whether a projection is required versus optional for the lender package is a core credit rule; the UI reflects it. |
| B159 | settlement-nav | medium | 1 (contractors-14-lawyer) | Whether legal advice should feed counterparty standing or a lien guard is a core rule; the UI reflects the gate that exists. |
| B167 | settlement-nav | high | 1 (contractors-17-farm-lender) | Credit pricing, covenant math, collateral valuation and the guarantee economics are engine-owned; the UX presents them faithfully. |
| B169 | rules-model | medium | 1 (contractors-17-farm-lender) | Full tax and accounting depth belongs to the accountant engagement; the lender desk only consumes the projection it produces. |
| B185 | settlement-nav | medium | 1 (contractors-22-equipment-dealer) | Equipment-loan pricing and settlement, and auction/relist fee rules. |
| B209 | rules-model | medium | 1 (crops-03-soybean) | Nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine. |
| B230 | rules-model | medium | 1 (crops-08-canola) | The actual legume-credit predicate in the rotation logic. |
| B260 | rules-model | medium | 1 (crops-15-cover-mix) | Residue decay and the per-field-year service-credit watermark are engine bookkeeping the UI can only display. |
| B289 | settlement-nav | medium | 1 (equipment-01-utility-tractor-75) | Auction commission, transport and lien release are server-side settlement rules. |
| B293 | settlement-nav | medium | 1 (equipment-02-row-crop-tractor-150) | Auction settlement and lien rules are server-side. |
| B297 | settlement-nav | medium | 1 (equipment-03-row-crop-tractor-300) | Auction and lien settlement are server-side. |
| B319 | settlement-nav | medium | 1 (equipment-09-skid-loader) | Auction settlement and lien rules are core. |
| B421 | rules-model | medium | 1 (finance-01-operating-line) | Credit pricing, standing factors and covenant evaluation live in the engine. |
| B422 | settlement-nav | medium | 1 (finance-01-operating-line) | Entity-specific seed evidence for interest is still thin; the UI must reconcile against the ledger, not assume. |
| B423 | rules-model | medium | 1 (finance-01-operating-line) | Refinancing duplicate-id protection is shared with term loans and is a core guard. |
| B424 | rules-model | medium | 1 (finance-02-term-loan) | Underwriting, interest accrual and covenant evaluation live in the engine. |
| B426 | settlement-nav | medium | 1 (finance-02-term-loan) | Collateral valuation is engine-side. |
| B429 | rules-model | low | 1 (finance-03-crop-insurance-policy) | Adjuster standing and fraud-fine handling are engine-side fairness rules; the UI can only report the outcome. |
| B433 | rules-model | low | 1 (finance-04-option-position) | A dry-run exercise preview that does not mutate state is an engine/route dependency. |
| B434 | rules-model | low | 1 (finance-05-futures-position) | Margin rates, maintenance floor and standing uplift are engine-owned; the UI only displays and previews them. |
| B435 | rules-model | low | 1 (finance-05-futures-position) | The nightly mark must expose per-position P&L, margin balance and floor as structured data. |
| B439 | tool-contract | low | 1 (finance-06-forward-marketing-contract) | Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI can only present them. |
| B442 | rules-model | low | 1 (finance-06-forward-marketing-contract) | Force majeure must be an engine decision with a structured result, not a caller label. |
| B446 | settlement-nav | medium | 1 (finance-07-collateral-lien) | Lien status must be queryable per asset so badges and sale guards agree everywhere. |
| B448 | settlement-nav | medium | 1 (finance-07-collateral-lien) | A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed for the blocked-sale card. |
| B452 | rules-model | low | 1 (finance-08-flower-enterprise-budget) | The demand cap and unsold-lot fallback must be an engine rule, not a UI guess. |
| B454 | settlement-nav | high | 1 (finance-09-warehouse-receipt) | Receipt records, eligible collateral, advance rates and lien guards are engine-owned. |
| B456 | tool-contract | low | 1 (finance-09-warehouse-receipt) | A structured sale-block reason with an enabling tool is needed for the blocked-sale card. |
| B459 | rules-model | low | 1 (finance-10-emergency-microloan) | Caps, period rate, period length and distress eligibility are engine-owned. |
| B463 | rules-model | medium | 1 (finance-10-emergency-microloan) | A second-draw guard and unique loan ids are engine rules; the UI can only surface them. |
| B464 | rules-model | low | 1 (finance-11-government-direct-credit) | Product caps, eligibility, denial authority and disbursement lag are engine-owned. |
| B465 | persistence-lineage | low | 1 (finance-11-government-direct-credit) | The farm-plan and cash-flow evidence must be persisted state, not free text in a tool argument. |
| B466 | settlement-nav | low | 1 (finance-11-government-direct-credit) | Night disbursement must create the cash and debt posting exactly once. |
| B468 | tool-contract | low | 1 (finance-11-government-direct-credit) | A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card. |
| B469 | rules-model | low | 1 (finance-13-coop-capital-call-and-default) | The call percentage, deferral cap, write-down share and standing penalties are engine-owned. |
| B471 | rules-model | low | 1 (finance-13-coop-capital-call-and-default) | One authoritative call id per year is engine state; a shadow pay-now path would need removal in core. |
| B472 | persistence-lineage | low | 1 (finance-13-coop-capital-call-and-default) | Deferral must be a real engine action with persisted count. |
| B473 | settlement-nav | low | 1 (finance-13-coop-capital-call-and-default) | Year-boundary settlement behaviour is engine-owned; the UI can only warn. |
| B531 | rules-model | medium | 1 (input-04-compost) | Amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned. |
| B578 | rules-model | medium | 1 (land-03-hill-quarter-160) | Crop rotation credits are engine agronomy. |
| B671 | settlement-nav | medium | 1 (processing-01-cheese-line) | Sale-gate enforcement across outlets, lien checks and NAV computation. |
| B686 | settlement-nav | medium | 1 (program-03-eco-carbon-cover) | Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned. The UI can only display them faithfully. |
| B692 | settlement-nav | medium | 1 (program-05-eco-biodiversity) | Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned. |
| B704 | settlement-nav | medium | 1 (seams-03-manure-digester-power-nutrient) | Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned; the UI presents them faithfully. |
| B706 | rules-model | high | 1 (seams-03-manure-digester-power-nutrient) | The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state. |
| B712 | settlement-nav | high | 1 (seams-05-storage-drying-sale-grade-single-gate) | Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path. |
| B716 | settlement-nav | medium | 1 (seams-09-collateral-lien-rating-solvency) | Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned. The UI faithfully presents them and flags disagreements rather than resolving them. |
| B721 | rules-model | medium | 1 (seams-10-futures-margin-night-call-solvency) | Emergency micro-credit terms belong to the credit system; the UI quotes them. |
| B872 | settlement-nav | medium | 1 (03-cash-bid-weight-advice-farmer) | A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle. |

## crop-completion (54)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B061 | rules-model | medium | 1 (animals-09-honey-bees) | Crop yield effects are engine seam rules; the UI shows the resulting change. |
| B065 | scheduler-night | medium | 1 (animals-10-fish-pond) | Harvest work-order resource binding is a scheduler/worker system detail. |
| B085 | rules-model | medium | 1 (automation-07-egg-collector) | The 0.08 dozen/head yield, condition decay and power gating are engine rules. |
| B094 | rules-model | medium | 1 (beneficial-01-lady-beetle) | Pest-pressure modelling, suppression arithmetic and the harvest-quality link are core-owned; the UI can present only the provisional band and observed outcomes. |
| B096 | settlement-nav | medium | 1 (beneficial-02-lacewing) | Suppression math, pest-pressure modelling and harvest settlement live in the core; the UI presents the provisional band and observed outcomes. |
| B098 | settlement-nav | medium | 1 (beneficial-03-parasitic-wasp) | Suppression, pest pressure and harvest settlement are core-owned; the UI displays the provisional band and observed results. |
| B1077 | rules-model | medium | 1 (59-florist-direct-bunch-farmer) | Storage decay and vase life come from the postharvest systems; the UI shows remaining days and condition. |
| B123 | settlement-nav | medium | 1 (contractors-01-custom-combine-harvest) | Harvest quality and moisture rules are engine-owned; the UI reflects them in the settlement rather than recomputing them. |
| B137 | rules-model | medium | 1 (contractors-07-custom-tillage) | Residue decomposition, compaction, erosion and the real effect of tillage on yield are engine-owned. This prompt asks only that the player sees an honest seedbed report. |
| B141 | rules-model | medium | 1 (contractors-08-custom-planting) | Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either. |
| B204 | persistence-lineage | medium | 1 (crops-01-corn) | Cross-year save semantics for harvests that cross the season boundary. |
| B208 | rules-model | medium | 1 (crops-02-corn-early) | Market pricing for the earlier harvest window. |
| B210 | rules-model | low | 1 (crops-03-soybean) | Pollination modeling for a light-dependent crop. |
| B215 | rules-model | medium | 1 (crops-04-winter-wheat) | `year_offset` harvest scheduling and Day-365 save semantics. |
| B217 | rules-model | medium | 1 (crops-04-winter-wheat) | The grain-handling profile and market pricing. |
| B219 | rules-model | low | 1 (crops-05-oats) | The nurse-crop interaction model. |
| B221 | rules-model | low | 1 (crops-05-oats) | Feed and food market pricing. |
| B223 | rules-model | medium | 1 (crops-06-sorghum) | The 56 lb/bu grain-handling profile and storage spoilage model. |
| B224 | rules-model | low | 1 (crops-06-sorghum) | Market pricing for sorghum and the corn comparison. |
| B229 | tool-contract | low | 1 (crops-07-sunflower) | Specialty oil contract terms and market pricing. |
| B231 | rules-model | medium | 1 (crops-08-canola) | The tiny-seed stand, crusting and shatter models. |
| B233 | rules-model | low | 1 (crops-08-canola) | Pollination and specialty oil terms. |
| B234 | rules-model | medium | 1 (crops-09-pumpkin) | The strongest-pollination yield model. |
| B235 | rules-model | low | 1 (crops-09-pumpkin) | The produce holding and chilling-injury model. |
| B236 | settlement-nav | low | 1 (crops-09-pumpkin) | Contract-gated settlement and direct-market pricing. |
| B241 | rules-model | low | 1 (crops-10-dry-bean) | Market pricing for dry beans. |
| B245 | rules-model | low | 1 (crops-11-barley) | Malting and feed market pricing. |
| B248 | settlement-nav | low | 1 (crops-12-potato) | Contract-gated settlement and potato market pricing. |
| B249 | rules-model | low | 1 (crops-12-potato) | The mandatory next-season tillage rule in the engine. |
| B250 | rules-model | low | 1 (crops-13-sugar-beet) | The sugar/tare quality model and clamp storability. |
| B251 | settlement-nav | low | 1 (crops-13-sugar-beet) | Cooperative contract settlement and the value-factor cap. |
| B253 | rules-model | low | 1 (crops-13-sugar-beet) | The mandatory next-season plow rule. |
| B261 | rules-model | low | 1 (crops-16-cut-flowers) | The cut counter must be published in field status for the four-cut UI to be truthful. |
| B262 | rules-model | low | 1 (crops-16-cut-flowers) | A hard cooling gate immediately after cutting is a core guarantee; without it the UI can warn but cannot enforce. |
| B266 | rules-model | low | 1 (crops-17-ornamental-sunflower) | The pollination-boost response and the bloom-stage cut gate must be live mechanics, not notices. |
| B309 | rules-model | medium | 1 (equipment-06-combine-class9) | Grain receiving and wet-holding clocks are server-side. |
| B340 | rules-model | medium | 1 (equipment-15-planter-16row) | The exact emergence, population-error, compaction and crop-yield math are engine-owned. |
| B348 | rules-model | medium | 1 (equipment-17-chisel-plow-12ft) | The exact residue-incorporation, compaction-relief and seedbed math, fuel burn and crop-yield response are engine-owned. |
| B350 | rules-model | medium | 1 (equipment-18-field-cultivator-15ft) | The exact seedbed-quality, weed-flush, residue and yield math, fuel burn and crop response are engine-owned. |
| B352 | rules-model | medium | 1 (equipment-19-subsoiler) | The exact compaction-relief, root-uptake and yield response, fuel uplift and draft math are engine-owned. |
| B361 | rules-model | medium | 1 (equipment-22-mulcher) | The exact biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned. |
| B364 | persistence-lineage | medium | 1 (equipment-23-stone-picker) | Today stone removal is consumed by harvest dockage; a potato bruise/blight-quality effect should be shown only if the engine actually consumes persisted stone state. Do not promise a quality change the simulation does not model. |
| B371 | rules-model | medium | 1 (equipment-25-mechanical-weeder) | The exact weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned. |
| B373 | rules-model | medium | 1 (equipment-26-row-hoe) | The exact weed removal, crop injury, yield and fuel math are engine-owned. |
| B522 | rules-model | medium | 1 (input-01-nitrogen-fertilizer) | Harvest-to-nutrition attribution requires engine result data; if the run report does not expose it, the UI cannot invent it. |
| B526 | rules-model | medium | 1 (input-02-phosphate-potash-fertilizer) | Harvest-to-removal attribution depends on engine result data. |
| B534 | rules-model | medium | 1 (input-04-compost) | Harvest-to-amendment attribution depends on engine result data. |
| B589 | settlement-nav | high | 1 (land-07-field-zones) | Soil sampling, zone soil derivation, yield-potential effect on harvest and zone NAV are engine models. |
| B707 | settlement-nav | medium | 1 (seams-04-soil-test-nitrate-credit-recommendation) | Turnaround randomness, composite math, sampling-condition rules, credit decay, recommendation math, nutrient uptake and yield/quality settlement are engine-owned. |
| B730 | settlement-nav | high | 1 (sensor-04-yield-monitor) | Harvest yield settlement is owned by the crop system; the monitor observes it but cannot change it. |
| B764 | rules-model | medium | 1 (water-07-pivot-irrigation-field-seam) | Soil-water response and crop yield effects are engine models. |
| B772 | persistence-lineage | medium | 1 (weed-02-herbicide-carryover) | Injury to a planted crop from carryover is engine yield modelling. |
| B780 | settlement-nav | medium | 1 (wildlife-01-deer) | Crop loss reaching yield or lot quality is engine settlement (`wildlife.ts:522-531`). |
| B921 | rules-model | medium | 1 (15-mycotoxin-phi-downgrade-farmer) | PHI enforcement at harvest and the residue-test outcome model. |

## machinery (44)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B014 | rules-model | medium | 2 (equipment-40-skid-loader-blade, equipment-41-skid-loader-forks) | Construction/wear math is engine-side. |
| B016 | rules-model | low | 2 (equipment-40-skid-loader-blade, equipment-41-skid-loader-forks) | Per-attachment economics are not yet evidenced; show actuals, not promises. |
| B1031 | scheduler-night | medium | 1 (48-used-equipment-sale-farmer) | Work-order binding and machine state come from the machinery/work-order system. |
| B1036 | scheduler-night | medium | 1 (49-machinery-auction-farmer) | Work-order binding comes from the machinery system. |
| B1039 | scheduler-night | medium | 1 (50-machine-age-condition-farmer) | Hours accrual depends on work-order recording in the machinery system. |
| B1041 | rules-model | medium | 1 (50-machine-age-condition-farmer) | Breakdown reliability modelling, if added, is engine work beyond this UX. |
| B252 | rules-model | medium | 1 (crops-13-sugar-beet) | Crop-scoped machine enforcement. |
| B257 | rules-model | medium | 1 (crops-14-alfalfa) | A distinct forage-cutter machine scope is a core guarantee, not a UI choice. |
| B288 | rules-model | high | 1 (equipment-01-utility-tractor-75) | Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI only shows them. |
| B290 | rules-model | high | 1 (equipment-01-utility-tractor-75) | Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect. |
| B292 | rules-model | high | 1 (equipment-02-row-crop-tractor-150) | Wear, fuel, service and breakdown are engine mechanics. |
| B296 | rules-model | high | 1 (equipment-03-row-crop-tractor-300) | Wear, fuel burn, service and breakdown are engine mechanics. |
| B298 | rules-model | medium | 1 (equipment-03-row-crop-tractor-300) | Field pace being implement-governed is a core simulation detail. |
| B303 | rules-model | medium | 1 (equipment-05-combine-class7) | Header crop scope, settings windows and loss math must be engine-exposed to be shown. |
| B312 | rules-model | low | 1 (equipment-07-grain-truck-25t) | Distance-based fuel accounting details and the default payload weight per bushel are core mechanics. |
| B315 | rules-model | low | 1 (equipment-08-second-grain-truck) | The economic claim of parallelisation is a simulation outcome, not something the UI can manufacture. |
| B316 | rules-model | low | 1 (equipment-08-second-grain-truck) | Distance fuel accounting and default bushel weights are core mechanics. |
| B322 | rules-model | low | 1 (equipment-10-irrigation-pivot) | Whether the pump consumes fuel from a buffer, and any yard-tank reserve behaviour, must come from the engine; do not invent a fuel gauge the simulation cannot honour. |
| B324 | rules-model | low | 1 (equipment-10-irrigation-pivot) | Auction commission, transport fees and depreciation floors are engine economics; the UI displays the final numbers. |
| B358 | rules-model | low | 1 (equipment-21-roller) | The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned. |
| B360 | rules-model | low | 1 (equipment-21-roller) | Any roller-specific setting (ballast, speed) should appear only if the engine models it. |
| B363 | rules-model | low | 1 (equipment-23-stone-picker) | The exact stone load, crop tolerance, dockage and fuel math are engine-owned. |
| B365 | rules-model | low | 1 (equipment-23-stone-picker) | The below-ceiling gate depends on a defined stone load; if the field has no stone data, the UI says "no stone survey" rather than implying a clean field. |
| B372 | persistence-lineage | low | 1 (equipment-25-mechanical-weeder) | Whether herbicide-resistance state is persisted is engine-dependent; the UI may show the strategic framing but must not claim a resistance change the simulation does not record. |
| B374 | tool-contract | low | 1 (equipment-26-row-hoe) | Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI warns rather than claiming a hard block it cannot guarantee. |
| B375 | persistence-lineage | low | 1 (equipment-26-row-hoe) | Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record. |
| B385 | rules-model | low | 1 (equipment-30-beet-defoliator-lifter) | Sugar percentage, tare and clamp quality math live in the engine. |
| B386 | tool-contract | low | 1 (equipment-30-beet-defoliator-lifter) | Whether a missing co-op contract is a hard gate or only a fallback is a core rule question; the UI must show exactly what the engine does. |
| B388 | rules-model | medium | 1 (equipment-31-grain-header-20ft) | Header loss, settings windows and mismatch penalties are engine math; the UI displays them. |
| B391 | rules-model | medium | 1 (equipment-32-corn-header-8row) | Header loss, mismatch and test-weight math live in the engine. |
| B394 | rules-model | low | 1 (equipment-33-grain-bin-and-silo) | Spoilage, shrink, heating and mycotoxin math live in the engine. |
| B396 | rules-model | low | 1 (equipment-33-grain-bin-and-silo) | Published resale anchors may differ from cash realisation at actual condition; the UI must show both clearly. |
| B402 | rules-model | high | 1 (equipment-35-grain-dryer) | Dryer wear and breakdown may not run on the Night tick; the UI can only display faults the engine produces. |
| B406 | rules-model | medium | 1 (equipment-36-barn-and-machine-shed) | The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give. |
| B413 | rules-model | low | 1 (equipment-38-greenhouse) | Energy/water consumption rules and protected-structure damage are engine-side. |
| B414 | rules-model | medium | 1 (equipment-39-skid-loader-bucket) | Construction condition gain and wear math live in the engine. |
| B416 | rules-model | low | 1 (equipment-39-skid-loader-bucket) | The economics of each attachment are not yet evidenced; the UI should show actual costs and returns rather than promised ones. |
| B496 | rules-model | medium | 1 (infra-06-gate) | Theft-night loss and its deterrence breakdown must be readable. |
| B696 | rules-model | medium | 1 (program-06-feed-disaster-aid) | Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it. |
| B699 | rules-model | medium | 1 (program-07-grazing-disaster-aid) | Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it. |
| B761 | rules-model | medium | 1 (water-06-tile-drainage-system) | The trafficability effect on machine work is engine rules; the UI reads the resulting status. |
| B809 | tool-contract | medium | 1 (workers-06-logistics-driver) | Contractor pool sizing and regional rates are engine-side; the planner only shows the quote and availability the engine publishes. |
| B824 | rules-model | medium | 1 (workers-11-neighbour-farmer) | A durable lend/borrow obligation (machine leaves, returns, late penalty) needs an engine record if it is not already modelled; the UX only displays it. |
| B947 | rules-model | high | 1 (22-stone-bruise-rock-ingestion-farmer) | Machine wear and downtime scheduling are machinery-system rules; the UI only presents them. |

## observe (40)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1001 | tool-contract | low | 1 (40-malting-barley-settlement-farmer) | Maltster quotas and buyer-specific specs depend on the contract model; the UX assumes published terms. |
| B1012 | rules-model | low | 1 (43-live-animal-auction-farmer) | Auction scheduling and buyer-demand events come from the market calendar. |
| B1024 | rules-model | low | 1 (46-calf-piglet-product-farmer) | Buyer demand for young stock comes from the market engine. |
| B1033 | rules-model | low | 1 (48-used-equipment-sale-farmer) | Auction versus direct channel pricing depends on the market engine. |
| B1037 | rules-model | low | 1 (49-machinery-auction-farmer) | Auction scheduling and buyer demand come from the market calendar. |
| B1047 | rules-model | low | 1 (52-land-auction-farmer) | Auction scheduling and listing supply come from the market/land engine. |
| B1052 | rules-model | low | 1 (53-solar-wind-electricity-farmer) | Field conversion and energy-asset state come from the diversification engine. |
| B1063 | rules-model | low | 1 (56-ecosystem-credit-sale-farmer) | Evidence kinds and verification rules come from the environmental engine. |
| B1069 | rules-model | low | 1 (57-custom-hire-farmer) | The offer and booking lifecycle is engine state; the UI renders it. |
| B1076 | persistence-lineage | low | 1 (59-florist-direct-bunch-farmer) | Standing derivation from persisted misses and bookings is an engine rule; the UX trusts and displays the outcome. |
| B1080 | rules-model | low | 1 (60-flower-cull-compost-farmer) | Food-safety soundness rules and donation eligibility are engine truth; the UI only explains the outcome. |
| B1088 | persistence-lineage | low | 1 (62-flower-specialty-contract-farmer) | Identity gating and cleanout/handling evidence are engine checks; the UI explains pass/fail. |
| B1093 | rules-model | low | 1 (63-flower-grade-premium-farmer) | Standing bounds and the events that move standing are engine rules; the UI explains the outcome. |
| B1101 | persistence-lineage | low | 1 (65-oilseed-sunflower-buyer-farmer) | Lot unit persistence and sale-precision rules are engine rules. |
| B1107 | rules-model | low | 1 (67-hunting-lease-easement-farmer) | Duty requirements and their day-90/day-120 timing are engine rules. |
| B1108 | settlement-nav | low | 1 (67-hunting-lease-easement-farmer) | Ledger account names and posting behavior are engine truth. |
| B1109 | rules-model | low | 1 (67-hunting-lease-easement-farmer) | How committed acres block crop development is an engine rule; the UI reflects it. |
| B1116 | settlement-nav | low | 1 (69-prevented-planting-indemnity-farmer) | Dedupe keys and Night settlement are engine rules. |
| B868 | rules-model | low | 1 (02-report-day-announcement-farmer) | Whether rhythm is on by default in a raw run; the UI must reflect the real state rather than assume it. |
| B874 | rules-model | low | 1 (03-cash-bid-weight-advice-farmer) | Buyer standing data and its pricing effects. |
| B876 | persistence-lineage | low | 1 (04-price-spike-event-farmer) | The market step that writes a persistent bumped evening close which later sales read. |
| B878 | rules-model | low | 1 (04-price-spike-event-farmer) | The event lifecycle and duration model that the countdown describes. |
| B889 | rules-model | low | 1 (07-price-forecast-farmer) | The marketing plan record and its evaluation rules. |
| B893 | tool-contract | low | 1 (08-advice-rumour-price-signal-farmer) | Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material. |
| B894 | rules-model | low | 1 (08-advice-rumour-price-signal-farmer) | Source availability and relationship state. |
| B896 | rules-model | low | 1 (09-futures-margin-liquidation-farmer) | Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it. |
| B902 | settlement-nav | low | 1 (10-futures-curve-farmer) | Whether positions store an expiry that settlement can distinguish. |
| B905 | settlement-nav | low | 1 (11-options-pricing-farmer) | The option settlement path and cash posting. |
| B910 | persistence-lineage | low | 1 (12-limit-order-price-provenance-farmer) | Market close recording and order persistence across days. |
| B911 | tool-contract | low | 1 (12-limit-order-price-provenance-farmer) | A stop-order tool, if the engine is expected to support the stop verbs. |
| B914 | rules-model | low | 1 (13-grain-grade-haircut-farmer) | Buyer standards and the spot sale path. |
| B922 | rules-model | low | 1 (15-mycotoxin-phi-downgrade-farmer) | Whether traceability completeness gates buyer acceptance or is advisory. |
| B932 | rules-model | low | 1 (18-milk-components-scc-farmer) | The spoilage share from cold-chain breaks and whether it reduces settled cash. |
| B940 | rules-model | low | 1 (20-honey-grade-buyer-bands-farmer) | Whether standing is global or per buyer, and how it decays, is engine state. |
| B956 | tool-contract | low | 1 (25-identity-preserved-settlement-farmer) | Buyer contract terms and delivery windows are marketing-channel rules. |
| B962 | tool-contract | low | 1 (27-buyer-reputation-farmer) | Default probability and payment timing are marketing-contract rules. |
| B971 | rules-model | low | 1 (30-elevator-settlement-ticket-farmer) | The exact numeric bases are engine truth; the UI's job is to display and reconcile them. |
| B973 | rules-model | low | 1 (31-haul-booking-queue-farmer) | Standing penalties and their effect on terms are marketing-channel rules. |
| B975 | rules-model | low | 1 (32-delivery-enforcement-farmer) | Whether a run or buyer requires delivery is a run-level engine setting; the UI can only display it. |
| B997 | rules-model | low | 1 (39-specialty-contract-farmer) | Lab turnaround and sampling precision are engine rules; the UI only shows the requested sample and returned result. |

## weather (35)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B036 | rules-model | medium | 1 (animals-03-beef-cow-calf) | Pasture growth, THI weather and predation come from environmental systems. |
| B041 | rules-model | high | 1 (animals-04-feedlot-cattle) | THI weather and storm/power events come from environmental systems. |
| B053 | rules-model | medium | 1 (animals-07-dairy-cow) | Heat and cold stress come from the weather system; the UI displays the signal. |
| B060 | rules-model | medium | 1 (animals-09-honey-bees) | Bloom calendars, weather and drift exposure come from environmental systems. |
| B077 | rules-model | high | 1 (automation-04-ventilation-controller) | Barn temperature, humidity and frost come from the weather system. |
| B082 | rules-model | medium | 1 (automation-05-irrigation-controller) | Soil moisture and weather come from the environmental systems. |
| B1003 | rules-model | medium | 1 (41-value-added-goods-farmer) | Cold-chain and storage-temperature modelling are engine rules; the UI only shows resulting shelf life. |
| B1051 | settlement-nav | medium | 1 (53-solar-wind-electricity-farmer) | Weather-linked generation would require engine work connecting daily radiation/wind to settlement; the UX only shows weather honestly. |
| B125 | rules-model | medium | 1 (contractors-02-custom-spraying) | Label, residue, weather and pollinator rules are engine-owned; the UI presents their decisions and never bypasses them. |
| B133 | rules-model | medium | 1 (contractors-05-custom-baling) | Weather forecast precision is a simulation dependency; the UI must show uncertainty rather than pretend certainty. |
| B170 | rules-model | medium | 1 (contractors-18-insurance-adjuster) | Loss estimation, coverage math, weather triggers and adjuster timing are engine-owned; the UX presents their results. |
| B191 | rules-model | medium | 1 (contractors-24-paid-weather-service) | The weather simulation and the accuracy/bias draw. |
| B274 | rules-model | medium | 1 (energy-01-solar-array) | Site condition loss, storm damage and decommission discharge are engine-side. |
| B278 | rules-model | medium | 1 (energy-02-wind-turbine) | Site condition, storm damage and decommission discharge are engine-side. |
| B310 | compliance | medium | 1 (equipment-07-grain-truck-25t) | Axle/GVW limits, frost restrictions and exemption rules are engine/compliance logic. |
| B317 | rules-model | medium | 1 (equipment-09-skid-loader) | Structure condition, storm-damage cap, spoilage contributions and resale are server-side. |
| B379 | rules-model | high | 1 (equipment-28-potato-planter-4row) | Potato emergence and stand modelling (soil temperature, crusting, frost) lives in the engine; the UI can only present what the engine exposes. |
| B387 | rules-model | medium | 1 (equipment-30-beet-defoliator-lifter) | Clamp frost-loss modelling and delivery windows are engine-side. |
| B390 | rules-model | medium | 1 (equipment-31-grain-header-20ft) | Weather-derived loss inputs and lodging modelling are engine-side. |
| B393 | rules-model | medium | 1 (equipment-32-corn-header-8row) | Lodging and weather loss inputs are engine-side. |
| B405 | rules-model | medium | 1 (equipment-36-barn-and-machine-shed) | Storm/flood damage math and structure failure rules live in the engine. |
| B409 | rules-model | medium | 1 (equipment-37-fuel-tank-and-water-system) | Water-system failure and storm/flood damage are engine-side. |
| B476 | rules-model | medium | 1 (infra-01-ditch) | Storm and flood damage must target infrastructure assets in the engine. |
| B480 | rules-model | medium | 1 (infra-02-culvert) | Weather events must target infrastructure assets and respect protection. |
| B591 | rules-model | medium | 1 (land-07-field-zones) | Per-zone weather and microclimate come from the weather system; the UI displays them. |
| B594 | rules-model | medium | 1 (land-08-field-rotation-history) | Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them. |
| B616 | rules-model | high | 1 (manure-03-manure-stockpile) | Storm runoff is a weather-driven engine effect; the UI can warn but not compute it. |
| B631 | rules-model | high | 1 (perennial-01-apple-orchard) | Frost and chilling come from the weather system; the UI displays the signal. |
| B633 | rules-model | high | 1 (perennial-02-vineyard-grape) | Frost and chilling come from the weather system. |
| B634 | rules-model | high | 1 (perennial-03-peach-orchard) | Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal. |
| B637 | rules-model | high | 1 (perennial-04-cherry-orchard) | Weather-driven chilling and frost come from the simulation. |
| B639 | rules-model | high | 1 (perennial-05-strawberry-planting) | Frost exposure for tender crops comes from the weather and water-rights systems. |
| B714 | rules-model | medium | 1 (seams-08-crop-insurance-evidence-indemnity) | Weather/crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system. |
| B760 | rules-model | high | 1 (water-06-tile-drainage-system) | Storm intensity and soil temperature come from the weather engine. |
| B808 | rules-model | medium | 1 (workers-06-logistics-driver) | Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules. The UX displays and explains them. |

## scoring (32)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B002 | settlement-nav | medium | 5 (infra-03-lane, infra-04-field-entrance +3) | Storm damage and NAV pricing come from the engine. |
| B020 | settlement-nav | high | 2 (perennial-03-peach-orchard, perennial-05-strawberry-planting) | NAV basis versus resale is a scoring detail. |
| B056 | rules-model | medium | 1 (animals-08-guardian-dog) | Scoring of protected-enterprise value is engine truth; the UI explains it at a high level. |
| B1032 | settlement-nav | high | 1 (48-used-equipment-sale-farmer) | Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines. |
| B1040 | settlement-nav | high | 1 (50-machine-age-condition-farmer) | The machinery NAV bucket and net-worth aggregation come from the scoring/finance engines. |
| B1044 | settlement-nav | high | 1 (51-structure-land-sale-farmer) | NAV buckets for land and structures come from the scoring engine. |
| B1053 | settlement-nav | high | 1 (53-solar-wind-electricity-farmer) | NAV treatment of energy assets and liabilities comes from scoring. |
| B1061 | settlement-nav | high | 1 (55-biogas-revenue-farmer) | NAV treatment of the digester asset comes from scoring. |
| B1065 | settlement-nav | high | 1 (56-ecosystem-credit-sale-farmer) | How credit value enters NAV comes from scoring; the UI can only display what exists. |
| B1128 | settlement-nav | high | 1 (72-deferred-payment-fee-farmer) | NAV treatment of receivables is a scoring rule. |
| B115 | rules-model | high | 1 (competitor-01-npc-hansen) | Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them. |
| B117 | rules-model | medium | 1 (competitor-02-npc-orchard) | Official-board versus neighbour reporting is a scoring-server concern; the UI cannot opt a neighbour into the board. |
| B275 | settlement-nav | medium | 1 (energy-01-solar-array) | Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle. |
| B279 | settlement-nav | medium | 1 (energy-02-wind-turbine) | Whether the power-continuity NAV bucket has a producer is a core question. |
| B282 | settlement-nav | medium | 1 (energy-03-biogas-digester) | NAV inclusion of the digester and digestate handling costs are core bookkeeping. |
| B286 | settlement-nav | medium | 1 (energy-04-power-export-meter) | Whether the optional power-availability NAV bucket has a producer is a core question. |
| B481 | settlement-nav | medium | 1 (infra-02-culvert) | The damage caps and NAV pricing must come from one engine authority. |
| B493 | settlement-nav | medium | 1 (infra-05-fence) | Storm damage and NAV pricing come from one authority. |
| B548 | settlement-nav | medium | 1 (input-08-crop-protection) | Residue settlement and certification consequences are engine and scoring rules. |
| B570 | settlement-nav | high | 1 (land-01-home-place-40) | The soil-quality NAV adjustment is engine scoring. |
| B585 | settlement-nav | medium | 1 (land-05-crp-ready-strip-35) | Annual payment posting and the NAV bucket live server-side; the UI can only display what the engine settles. |
| B587 | settlement-nav | high | 1 (land-06-dads-place-240) | Soil-quality NAV adjustment and bounded capital gain are server-side scoring. |
| B629 | settlement-nav | high | 1 (perennial-01-apple-orchard) | NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine actually uses. |
| B632 | settlement-nav | high | 1 (perennial-02-vineyard-grape) | NAV basis versus removal resale is a scoring detail; the UI displays the engine's numbers. |
| B635 | settlement-nav | high | 1 (perennial-04-cherry-orchard) | NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over. |
| B682 | persistence-lineage | high | 1 (program-01-fsa-arc-plc) | Program election persistence across years and NAV/scoring treatment. |
| B685 | persistence-lineage | high | 1 (program-02-crp-conservation-reserve) | Contract persistence over the multi-year commitment and NAV/scoring treatment. |
| B748 | settlement-nav | high | 1 (water-03-water-right-acquisition) | NAV treatment of rights is engine scoring. |
| B757 | settlement-nav | high | 1 (water-05-frost-and-winterisation) | Insurance and NAV effects of frost losses are engine scoring. |
| B794 | settlement-nav | high | 1 (workers-01-farm-owner) | Off-farm income and NAV treatment are engine scoring. |
| B795 | rules-model | medium | 1 (workers-02-foreman) | Span limits, allowlist/blocklist, review scoring and the override floor are engine rules. |
| B862 | rules-model | medium | 1 (workers-23-flower-cutting-crew) | No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if it is published. |

## livestock-husbandry (29)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B037 | rules-model | low | 1 (animals-03-beef-cow-calf) | Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction. |
| B070 | rules-model | medium | 1 (automation-02-robotic-milker) | The exact `set_milking` effect, condition decay and power gating are engine rules. |
| B071 | rules-model | high | 1 (automation-02-robotic-milker) | Milk production, tank temperature and mastitis come from the dairy system. |
| B075 | rules-model | high | 1 (automation-03-auto-scraper) | Herd manure production and nutrient content come from the livestock and nutrient systems. |
| B078 | rules-model | high | 1 (automation-04-ventilation-controller) | Herd health and welfare are livestock engine state. |
| B087 | rules-model | high | 1 (automation-07-egg-collector) | Flock production, health and withdrawal come from the livestock system. |
| B1011 | rules-model | medium | 1 (43-live-animal-auction-farmer) | Shrink and yardage rates, and transport welfare rules, come from the livestock/logistics systems. |
| B1025 | rules-model | high | 1 (46-calf-piglet-product-farmer) | Breeding and weaning ages come from the herd model. |
| B1028 | rules-model | medium | 1 (47-deadstock-versus-cull-farmer) | Cull pricing and gates come from the livestock engine. |
| B103 | persistence-lineage | medium | 1 (certification-01-organic) | Whether certification carries into a later run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not. |
| B1059 | rules-model | medium | 1 (55-biogas-revenue-farmer) | Manure production and digestate nutrient content come from the herd/environmental systems. |
| B1126 | rules-model | medium | 1 (72-deferred-payment-fee-farmer) | Buyer default markers are an engine/market rule; the UX shows risk only when the state supports it. |
| B113 | rules-model | medium | 1 (certification-06-pollinator-friendly) | Hive health and pollination yield effects are engine mechanics; the UI links to them but does not promise a yield increase from the badge alone. |
| B226 | rules-model | medium | 1 (crops-07-sunflower) | The pollination boost model and hive-density response. |
| B259 | rules-model | medium | 1 (crops-15-cover-mix) | Grazing needs herd interaction; a no-herd persona cannot use it. |
| B280 | rules-model | medium | 1 (energy-03-biogas-digester) | Herd head count, digestate inventory and soil application must be server-side state. |
| B300 | rules-model | medium | 1 (equipment-04-self-propelled-sprayer) | Drift tolerance and bee-hazard conditions are server-side checks. |
| B325 | rules-model | high | 1 (equipment-11-tmr-mixer) | The exact milk-yield, SCC and herd-health response to a ration, feed digestibility and per-component nutrient math are engine-owned. |
| B334 | tool-contract | medium | 1 (equipment-13-bulk-milk-tank) | A dedicated pickup-scheduling verb and a player-initiated dump action must exist in the engine before the UI can offer them; today milk settles through sale tools. |
| B408 | tool-contract | medium | 1 (equipment-37-fuel-tank-and-water-system) | Fuel burn, freeze fraction and animal refusal math live in the engine. |
| B551 | rules-model | medium | 1 (input-10-tmr-ration) | Species ration requirements, the component list, completeness evaluation, gain and milk response and the switch penalty are engine-owned. |
| B688 | persistence-lineage | medium | 1 (program-03-eco-carbon-cover) | Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not. |
| B705 | rules-model | high | 1 (seams-03-manure-digester-power-nutrient) | Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system. |
| B806 | rules-model | medium | 1 (workers-05-livestock-worker) | The exact herd-health effect of each chore is engine-driven; the UX surfaces the outcome and the contributing chores. |
| B869 | settlement-nav | medium | 1 (02-report-day-announcement-farmer) | The finance path that turns a changed close into cash or receivables when the player sells. |
| B873 | rules-model | high | 1 (03-cash-bid-weight-advice-farmer) | Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight. |
| B933 | rules-model | high | 1 (18-milk-components-scc-farmer) | Herd-health and milk-production models that set components and SCC. |
| B937 | rules-model | medium | 1 (19-egg-shell-quality-farmer) | Poultry production, health and housing models that set shell quality. |
| B952 | rules-model | medium | 1 (24-welfare-premium-farmer) | Care-action costs and effects are livestock-system rules. |

## livestock-health (26)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B044 | rules-model | high | 1 (animals-05-sheep) | Flystrike, parasite and heat probabilities come from engine disease and weather models. |
| B052 | compliance | medium | 1 (animals-07-dairy-cow) | HPAI hold and withdrawal durations are engine compliance rules. |
| B076 | rules-model | medium | 1 (automation-04-ventilation-controller) | The +0.5 health effect, condition decay and power gating are engine rules. |
| B100 | settlement-nav | medium | 1 (beneficial-04-predatory-mite) | Disease-pressure modelling, suppression and harvest settlement are core-owned; the UI presents the provisional band and observed severity. |
| B1019 | compliance | high | 1 (45-cull-cow-sale-farmer) | Standstill and withdrawal rules come from the herd-health and compliance systems. |
| B1027 | rules-model | high | 1 (47-deadstock-versus-cull-farmer) | Disease-control movement restrictions come from the herd-health system. |
| B146 | rules-model | high | 1 (contractors-10-veterinarian) | Disease progression, treatment efficacy, reproduction and the accuracy/bias reply model are engine-owned. The UX asks only that the results and the advice-versus-procedure split are visible. |
| B149 | rules-model | medium | 1 (contractors-11-crop-consultant-agronomist) | Crop-pest dynamics, nutrient response, advice accuracy/bias and the effect of a treatment are engine-owned; the UX only makes them visible. |
| B164 | rules-model | medium | 1 (contractors-16-beekeeper-pollination-contract) | Pollination yield math, colony health, apiary seams and bloom estimation from GDD are engine-owned; the UX makes their state legible. |
| B180 | persistence-lineage | medium | 1 (contractors-21-food-safety-residue-lab) | Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned; the UX presents their state and gates. |
| B181 | rules-model | high | 1 (contractors-21-food-safety-residue-lab) | The full veterinary treatment model is the vet's surface; this prompt only reads its records. |
| B206 | rules-model | medium | 1 (crops-02-corn-early) | The disease and yield model that turns hybrid ratings into bushels. |
| B216 | rules-model | medium | 1 (crops-04-winter-wheat) | The Fusarium/DON disease model and straw byproduct registration. |
| B220 | rules-model | medium | 1 (crops-05-oats) | The small-grain disease and frost model. |
| B243 | rules-model | medium | 1 (crops-11-barley) | Fusarium/DON disease pressure and the 48 lb/bu grain profile. |
| B411 | rules-model | medium | 1 (equipment-38-greenhouse) | Climate progression, disease math and pest pressure live in the engine. |
| B412 | rules-model | medium | 1 (equipment-38-greenhouse) | A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces. |
| B437 | rules-model | medium | 1 (finance-05-futures-position) | The payable treatment of losses beyond margin must be readable in the obligations view. |
| B542 | rules-model | medium | 1 (input-06-biologicals) | If the engine has no seed-treatment hook in planting, adding it is core work; the UI must not pretend the treatment was applied. |
| B555 | rules-model | medium | 1 (input-11-mineral-mix-species-safety) | Copper composition, the toxicity model, withdrawal days and the sale gate are engine-owned. |
| B556 | rules-model | medium | 1 (input-11-mineral-mix-species-safety) | Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check. |
| B661 | settlement-nav | medium | 1 (pest-07-potato-provisional-diseases) | Whether PVY and blackleg get live pressure, treatment and settlement paths. |
| B662 | rules-model | medium | 1 (pest-07-potato-provisional-diseases) | First-match ordering among potato diseases. |
| B814 | rules-model | high | 1 (workers-08-stockperson) | Diagnostic models, parasite dynamics, disease transmission, skill floors and treatment effects live in the engine. The UX presents readings and consequences. |
| B941 | rules-model | high | 1 (20-honey-grade-buyer-bands-farmer) | Hive health and treatment withdrawal timing come from the apiary systems; the sale UI only reflects them. |
| B991 | rules-model | medium | 1 (37-coop-patronage-farmer) | Tax treatment of the cash half is a finance-system rule the UI merely labels. |

## labour-system (24)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B045 | tool-contract | high | 1 (animals-05-sheep) | Shearing labour availability is a worker/contractor system detail. |
| B073 | rules-model | high | 1 (automation-02-robotic-milker) | Labour-hour valuation is the worker system's truth. |
| B1105 | rules-model | medium | 1 (66-agritourism-season-revenue-farmer) | Owner-hour conflict resolution comes from the labour system. |
| B126 | rules-model | medium | 1 (contractors-03-custom-hauling) | Whether a haul crew hire has any gameplay effect beyond cost and standing is a core design question; the UI must not invent an effect. |
| B130 | scheduler-night | medium | 1 (contractors-04-tile-drainage-installer) | Whether a booked crew completes automatically or through a scheduled work order is a scheduler decision. |
| B145 | rules-model | medium | 1 (contractors-09-custom-drilling) | Whether drilling and planting share one crew pool or two is a simulation design question; the UX reflects the configured pool. |
| B161 | rules-model | medium | 1 (contractors-15-union-representative) | The full labour system, retention model and how advice affects decisions are engine-owned; the UX surfaces the numbers that exist. |
| B410 | rules-model | medium | 1 (equipment-37-fuel-tank-and-water-system) | Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives. |
| B451 | settlement-nav | medium | 1 (finance-08-flower-enterprise-budget) | Per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as real postings. |
| B597 | scheduler-night | medium | 1 (land-09-flower-field-zones) | Whether a flower cut binds a cutter and crew through the scheduler is engine work. |
| B679 | settlement-nav | medium | 1 (processing-07-flower-grading-line) | Labour/energy/packaging cost model, NAV/resale and the florist buyer outlet. |
| B802 | rules-model | medium | 1 (workers-04-field-worker) | The exact lab latency draw, ramp extension in peak seasons, field skill floor and fatigue formula live in the engine. The UX displays and explains them; it does not recompute them. |
| B803 | rules-model | medium | 1 (workers-04-field-worker) | Payroll penalties and workers' compensation math are engine-side. Show totals and plain-language reasons only. |
| B805 | rules-model | medium | 1 (workers-05-livestock-worker) | Welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine. The UX shows the states and explains them. |
| B829 | settlement-nav | low | 1 (workers-13-cooperative-representative) | Equity valuation, call sizing and timing, patronage rate, penalties, haircut and settlement are engine rules. The UX displays them. |
| B835 | rules-model | low | 1 (workers-15-food-bank) | Safety gate rules, standing deltas, intake caps and phases, distance limits and replay protection are engine rules. The UX presents them. |
| B838 | rules-model | low | 1 (workers-16-neighbour-orchard) | Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules. The UX shows them. |
| B840 | rules-model | low | 1 (workers-17-neighbour-creek) | Setback distances, runoff and drift risk, standing deltas, water-right limits and curtailment are engine rules. The UX shows them. |
| B842 | rules-model | low | 1 (workers-18-neighbour-town) | Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules. The UX presents them. |
| B844 | rules-model | low | 1 (workers-18-neighbour-town) | No social or home-life simulation is intended. |
| B847 | rules-model | low | 1 (workers-19-landlord-hansen) | No social or home-life relationship with the lessor is simulated. |
| B848 | rules-model | low | 1 (workers-20-processor) | Payout pricing, welfare standing effects, spoilage timers, pickup scheduling and clawbacks are engine rules. The UX presents them. |
| B858 | rules-model | low | 1 (workers-22-input-supplier) | If standing is not published as a read model, the card must show a generic supplier and say so honestly. |
| B860 | scheduler-night | high | 1 (workers-23-flower-cutting-crew) | Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, the UI must show a generic labour line rather than invent hours. |

## storage-logistics (22)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B015 | tool-contract | medium | 2 (equipment-40-skid-loader-blade, equipment-41-skid-loader-forks) | Configure-before-bind refusal is a core workflow dependency. |
| B134 | rules-model | high | 1 (contractors-06-custom-trucking) | Full truck routing, distance-based freight, axle-weight physics and CDL/exemption enforcement are engine-owned. This prompt requires their outcomes to be surfaced, not reimplemented. |
| B186 | scheduler-night | medium | 1 (contractors-22-equipment-dealer) | Scheduler work-order binding and delivery. |
| B227 | rules-model | medium | 1 (crops-07-sunflower) | The pound-based oilseed profile and self-heating storage model. |
| B232 | rules-model | medium | 1 (crops-08-canola) | The small-seed storage self-heating model. |
| B238 | rules-model | medium | 1 (crops-10-dry-bean) | The drying, heat-damage and storage-rot models. |
| B244 | rules-model | medium | 1 (crops-11-barley) | The storage and spoilage model. |
| B318 | scheduler-night | medium | 1 (equipment-09-skid-loader) | Construct work-order binding and attachment effects are engine mechanics. |
| B378 | rules-model | medium | 1 (equipment-27-forage-cutter) | Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI reflects the actual rule rather than promising a block the simulation does not enforce. |
| B395 | rules-model | medium | 1 (equipment-33-grain-bin-and-silo) | Silo heating currently uses a fixed 25 °C assumption; the UI must show the value it receives and label it an estimate. |
| B397 | rules-model | medium | 1 (equipment-33-grain-bin-and-silo) | Bin-entry safety enforcement is engine-side; the UI can present gates but cannot invent them. |
| B415 | tool-contract | medium | 1 (equipment-39-skid-loader-bucket) | Configure-before-bind may currently be refused; that is a core workflow dependency. |
| B603 | settlement-nav | medium | 1 (logistics-01-feed-mill-receiver) | Freight rates, drying charges and settlement math are server-side. |
| B604 | rules-model | medium | 1 (logistics-01-feed-mill-receiver) | The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI needs one honest row per real receiver. |
| B718 | rules-model | high | 1 (seams-09-collateral-lien-rating-solvency) | Warehouse receipts and commodity pricing belong to the storage and market systems; the lender reads them. |
| B789 | settlement-nav | medium | 1 (wildlife-04-vole) | Storage-loss modelling is engine settlement. |
| B822 | rules-model | medium | 1 (workers-11-neighbour-farmer) | Standing deltas, complaint magnitudes, drift risk, NPC behavior and elevator slot allocation are engine rules. The UX presents them. |
| B864 | rules-model | medium | 1 (01-seasonal-price-path-farmer) | Storage cost, shrink and spoilage models that feed the projector. |
| B913 | settlement-nav | medium | 1 (13-grain-grade-haircut-farmer) | The elevator settlement ticket and discount schedule data. |
| B918 | settlement-nav | medium | 1 (14-moisture-shrink-drying-farmer) | Elevator shrink and drying fee calculation in settlement. |
| B934 | rules-model | medium | 1 (18-milk-components-scc-farmer) | Block processing economics and storage. |
| B976 | rules-model | high | 1 (32-delivery-enforcement-farmer) | Freight, queue and ticket math belong to the elevator and logistics systems. |

## input-market (21)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1071 | rules-model | high | 1 (58-forage-seed-byproduct-farmer) | Seed being purchase-only is a core input-market rule; the UX reflects it but does not change it. |
| B195 | rules-model | medium | 1 (contractors-25-neighbour-coffee) | The seeded noisy advice generation and its accuracy/bias draw. |
| B198 | rules-model | medium | 1 (contractors-26-extension-bulletin) | Seeded advice generation and the accuracy/bias draw. |
| B346 | rules-model | medium | 1 (equipment-16-pull-type-sprayer-60ft) | Boom cleanout/drain behaviour and residual chemical handling are engine-owned; do not show a cleanout control that does not affect state. |
| B367 | rules-model | medium | 1 (equipment-24-lime-capable-spreader) | The exact pH buffering, lime dissolution, crop-response and staleness math are engine-owned. |
| B369 | rules-model | medium | 1 (equipment-24-lime-capable-spreader) | Whether pH sufficiency or lime staleness is a hard booking gate is engine-dependent; warn rather than promise a block the UI cannot enforce. |
| B529 | rules-model | medium | 1 (input-03-lime) | Whether lime can be applied in any season or only in a window is an engine rule. |
| B533 | persistence-lineage | low | 1 (input-04-compost) | The 365-day duration and its persistence across the year boundary are engine state. |
| B535 | rules-model | low | 1 (input-05-biochar) | The biochar profile, effect sizes, 730-day duration, stacking caps and nutrient effects are engine-owned. |
| B538 | persistence-lineage | low | 1 (input-05-biochar) | Persistence of amendments across the year boundary is engine state. |
| B539 | rules-model | low | 1 (input-06-biologicals) | Amendment profiles, effect sizes, durations, stacking caps and uptake-factor maths are engine-owned. |
| B541 | persistence-lineage | low | 1 (input-06-biologicals) | The 120-day and 60-day durations and their persistence are engine state. |
| B544 | persistence-lineage | low | 1 (input-07-seed-and-varieties) | Whether population fully persists into the crop stand is an engine guarantee; the UI must not claim a stand it cannot show. |
| B546 | rules-model | medium | 1 (input-07-seed-and-varieties) | Saved-seed and relicensing rules are engine rules where they exist. |
| B550 | rules-model | low | 1 (input-08-crop-protection) | Standard vs strict mode behaviour is an engine rule; the UI must state which mode is active and what it changes. |
| B554 | rules-model | low | 1 (input-10-tmr-ration) | Expected-vs-actual attribution requires engine result data. |
| B558 | rules-model | low | 1 (input-11-mineral-mix-species-safety) | The species-scope enforcement lives in the engine; the UI can only reflect its verdict. |
| B562 | rules-model | low | 1 (input-12-diesel) | Tank expansion is an asset/engine feature if it does not exist yet. |
| B564 | persistence-lineage | low | 1 (inputs-09-flower-seed-and-plugs) | Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets. |
| B856 | rules-model | medium | 1 (workers-22-input-supplier) | Delivery scheduling, prepayment, partial-fill and refund/restocking-fee math are engine rules (`input-market.ts`). |
| B882 | rules-model | medium | 1 (05-supply-shock-pricing-farmer) | Enterprise economics models that turn input costs into margins. |

## flower-enterprise (20)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1015 | rules-model | medium | 1 (44-negotiated-sale-farmer) | Buyer standing and reputation effects come from the reputation system. |
| B1048 | rules-model | medium | 1 (52-land-auction-farmer) | Lease and purchase accounting come from the land/finance systems. |
| B1067 | rules-model | medium | 1 (57-custom-hire-farmer) | Standing and dominance-guard rules come from the community/reputation system. |
| B1111 | rules-model | medium | 1 (68-noncrop-insurance-claim-farmer) | Event magnitude pricing comes from the event system. |
| B1115 | rules-model | medium | 1 (69-prevented-planting-indemnity-farmer) | The multi-day event and its loss determination come from the event system. |
| B417 | scheduler-night | medium | 1 (equipment-42-flower-cutter) | Cutting is not yet a schedulable work-order operation or specialty for `cut_flowers`; this is a core scheduler dependency. The UI must show the queue state honestly. |
| B450 | tool-contract | medium | 1 (finance-08-flower-enterprise-budget) | A flower enterprise economic view with per-cut revenue, cost stack and provenance is needed; the UI cannot assemble a trustworthy margin from raw tool output. |
| B470 | settlement-nav | medium | 1 (finance-13-coop-capital-call-and-default) | The day-30 issue and due-day settlement must run in the Night system; the UI cannot create a call. |
| B511 | rules-model | medium | 1 (infra-12-controlled-drainage-outlet) | Whether the outlet is blocked per field or per drainage system is an engine data-model decision. |
| B518 | rules-model | medium | 1 (infrastructure-09-flower-cooler) | Cooler resale value and lease compensation are engine/finance rules where they exist. |
| B565 | rules-model | medium | 1 (inputs-09-flower-seed-and-plugs) | Saved-seed and relicensing rules for flowers are engine rules where they exist. |
| B690 | rules-model | medium | 1 (program-04-eco-water-quality) | Soil-test turnaround randomness, composite counts and sampling-condition rules come from the precision-agronomy systems; the UI reports them. |
| B693 | rules-model | medium | 1 (program-05-eco-biodiversity) | Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide. |
| B708 | rules-model | medium | 1 (seams-04-soil-test-nitrate-credit-recommendation) | Soil nutrient state is owned by the soil system; the UI reads and displays it. |
| B736 | rules-model | medium | 1 (sensor-06-prepaid-subscription-feeds) | Advice truth and noise come from the advice system; the feed changes fidelity, not facts. |
| B946 | rules-model | medium | 1 (22-stone-bruise-rock-ingestion-farmer) | Soil maps and field conditions come from the environmental and crops systems. |
| B959 | rules-model | medium | 1 (26-traceability-chain-audit-farmer) | Residue test science and outcomes belong to the food-safety system. |
| B979 | rules-model | medium | 1 (33-elevator-buyer-ranking-farmer) | Standing effects on offers belong to the reputation system. |
| B984 | tool-contract | medium | 1 (35-contract-default-appeal-farmer) | Default probability and buyer behavior come from the reputation and contract systems. |
| B990 | rules-model | medium | 1 (37-coop-patronage-farmer) | Co-op failure probability and write-down rules belong to the co-op system. |

## compliance-system (17)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B017 | compliance | medium | 2 (infra-01-ditch, infra-02-culvert) | Inspection risk and seeded outcomes are engine rules. |
| B018 | compliance | medium | 2 (infra-05-fence, infra-06-gate) | The 140-day clock and inspection risk are engine rules. |
| B1026 | compliance | medium | 1 (47-deadstock-versus-cull-farmer) | Disposal deadlines, compliance penalties and method costs come from the waste/environmental system. |
| B111 | compliance | medium | 1 (certification-05-local-csa) | Audit draws and transition accounting are engine-owned. |
| B1117 | compliance | medium | 1 (69-prevented-planting-indemnity-farmer) | Acreage report requirements are compliance rules. |
| B147 | compliance | medium | 1 (contractors-10-veterinarian) | The full drug formulary, dosage and script rules are core compliance systems; the UI reflects the gates that exist. |
| B174 | compliance | medium | 1 (contractors-19-certification-auditor) | A bookable inspector interaction would require core/registry work; this prompt deliberately presents seeded audits instead. |
| B176 | tool-contract | high | 1 (contractors-19-certification-auditor) | Detailed certification standards and record schemas are compliance content; the binder reads what exists. |
| B182 | compliance | high | 1 (contractors-21-food-safety-residue-lab) | Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change. |
| B485 | compliance | medium | 1 (infra-03-lane) | The 150-day inspection clock and its risk are engine rules. |
| B488 | compliance | medium | 1 (infra-04-field-entrance) | The 180-day inspection clock and seeded risk are engine rules. |
| B500 | compliance | medium | 1 (infra-07-pump) | The 110-day clock and inspection risk are engine rules. |
| B615 | compliance | medium | 1 (manure-03-manure-stockpile) | MMP fee and penalty rules are server-side compliance. |
| B694 | compliance | medium | 1 (program-05-eco-biodiversity) | Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule. |
| B792 | compliance | medium | 1 (workers-01-farm-owner) | Qualification and certification logic is engine code; the UI shows the outcome. |
| B950 | compliance | medium | 1 (23-certification-premium-farmer) | Compliance evidence requirements come from the compliance system; the UI presents the checklist. |
| B994 | compliance | medium | 1 (38-direct-channel-farmer) | Certification state comes from the certification system; the UI only gates on it. |

## power-system (17)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B006 | rules-model | medium | 3 (automation-03-auto-scraper, automation-06-grain-dryer-controller +1) | Power comes from the power system. |
| B068 | rules-model | high | 1 (automation-01-auto-feeder) | Grid outage and generator behavior come from the power system. |
| B072 | rules-model | high | 1 (automation-02-robotic-milker) | Generator and grid behavior come from the power system. |
| B079 | rules-model | high | 1 (automation-04-ventilation-controller) | Power and generator behavior come from the power system. |
| B080 | rules-model | medium | 1 (automation-05-irrigation-controller) | Uniformity gain, condition decay, power gating and the timer's exact behavior are engine rules. |
| B088 | rules-model | high | 1 (automation-08-generator-auto-transfer) | Fuel burn, generator output, power gating and transfer behavior are engine rules. |
| B089 | rules-model | high | 1 (automation-08-generator-auto-transfer) | Grid outage events come from the environmental/storm system. |
| B092 | rules-model | high | 1 (automation-09-security-camera) | Power availability and generator reserve are engine-owned; the UI reads and explains them rather than recomputing them. |
| B1054 | rules-model | high | 1 (54-net-metering-farmer) | Outage frequency, generator fuel cost and power-gating rules come from the power/utilities engine. |
| B1056 | rules-model | medium | 1 (54-net-metering-farmer) | Automation power dependencies come from the automation systems. |
| B1060 | rules-model | medium | 1 (55-biogas-revenue-farmer) | Power availability comes from the power system. |
| B281 | rules-model | low | 1 (energy-03-biogas-digester) | Flat revenue cadence and the once-per-year guard are engine rules the UI displays. |
| B283 | settlement-nav | medium | 1 (energy-04-power-export-meter) | Metered kWh must flow from a real site settlement; the meter cannot invent power. |
| B285 | settlement-nav | high | 1 (energy-04-power-export-meter) | Grid outage gating and lien-release rules are engine-side gates the UI can only surface. |
| B499 | rules-model | medium | 1 (infra-07-pump) | Power availability and its interaction with the pump come from the power seam. |
| B501 | rules-model | high | 1 (infra-08-generator) | The bridge between the generator infrastructure asset and power availability is engine-owned. |
| B509 | rules-model | medium | 1 (infra-10-farm-security-controls) | Camera servicing and power come from the automation and power seams. |

## contractor-capacity (14)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B129 | tool-contract | low | 1 (contractors-04-tile-drainage-installer) | Tile spacing, depth and engineering choices would need core design work; the player buys a service, not a drainage design tool. |
| B140 | rules-model | low | 1 (contractors-08-custom-planting) | Stand establishment, emergence, population and depth quality are engine-owned. The UX shows their outcome; it does not redesign them. |
| B143 | rules-model | low | 1 (contractors-09-custom-drilling) | Drilling-versus-planting agronomy, emergence and residue handling are engine-owned; the UI translates their outcomes. |
| B151 | rules-model | low | 1 (contractors-11-crop-consultant-agronomist) | Whether the consultant's conflict should force a second opinion is a core rule question; the UX can strongly nudge but cannot change the rule. |
| B154 | rules-model | low | 1 (contractors-12-nutritionist) | Whether the conflict should force a second opinion is a core rule; the UX can only surface and encourage it. |
| B158 | tool-contract | low | 1 (contractors-14-lawyer) | The full contract/legal model, dispute adjudication and negotiation mechanics are engine-owned; the UX surfaces their state and gates. |
| B162 | rules-model | low | 1 (contractors-15-union-representative) | Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them. |
| B166 | tool-contract | low | 1 (contractors-16-beekeeper-pollination-contract) | Whether standing with the apiary should change contract terms is a core rule; the UX only reports the relationship honestly. |
| B189 | settlement-nav | low | 1 (contractors-23-market-analyst) | Settlement support for advanced instruments (HTA/options) where not modeled. |
| B190 | scheduler-night | low | 1 (contractors-23-market-analyst) | Owner-hours accounting and the scheduler's night delivery. |
| B193 | scheduler-night | low | 1 (contractors-24-paid-weather-service) | The work-window gating rules in the scheduler. |
| B194 | settlement-nav | low | 1 (contractors-24-paid-weather-service) | Subscription settlement and the freshness clock. |
| B196 | rules-model | low | 1 (contractors-25-neighbour-coffee) | Owner-hours accounting and one-day lag delivery. |
| B199 | rules-model | low | 1 (contractors-26-extension-bulletin) | Owner-hours accounting and three-day lag delivery. |

## value-added-processing (14)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B022 | rules-model | low | 2 (processing-03-canning-line, processing-04-freezing-line) | Spoilage behavior, lot minting and ids. |
| B1009 | tool-contract | medium | 1 (42-processing-custom-slaughter-farmer) | Payment terms negotiated with a processor depend on the contract model. |
| B1096 | rules-model | medium | 1 (64-flower-holiday-demand-farmer) | The shelf-life spoilage share and write-down rules are engine rules. |
| B1120 | rules-model | medium | 1 (70-revenue-protection-guarantee-farmer) | Timeliness rules and claim keys are engine rules. |
| B420 | rules-model | medium | 1 (equipment-42-flower-cutter) | Resale fee math is engine-side; the UI shows the published fee lines. |
| B431 | settlement-nav | medium | 1 (finance-04-option-position) | Nightly expiry and settlement notices must reach the Inbox and Deadline wall. |
| B436 | rules-model | medium | 1 (finance-05-futures-position) | Margin-call and cure-deadline notices must reach the Inbox and Deadline wall. |
| B627 | rules-model | medium | 1 (manure-06-waste-duty) | The Night tick that advances waste deadlines is server-side; the UI reflects settled state. |
| B670 | rules-model | medium | 1 (processing-01-cheese-line) | Spoilage share past shelf life, batch-minting rules and id formats. |
| B672 | rules-model | low | 1 (processing-02-butter-line) | Spoilage behavior, lot minting and id format. |
| B673 | rules-model | low | 1 (processing-05-curing-line) | Quality development during curing, spoilage behavior, lot minting and ids. |
| B720 | settlement-nav | medium | 1 (seams-10-futures-margin-night-call-solvency) | Cash and payables postings flow through the finance system; the UI shows the ledger lines. |
| B755 | rules-model | medium | 1 (water-05-frost-and-winterisation) | The winterisation deadline day and burst seeding are engine rules. |
| B953 | rules-model | high | 1 (24-welfare-premium-farmer) | Processor acceptance policy comes from the processing system. |

## leases (13)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1043 | rules-model | medium | 1 (51-structure-land-sale-farmer) | Parcel ownership, leases and transfers come from the land/lease engine. |
| B398 | rules-model | medium | 1 (equipment-34-root-storage-cellar) | Cure/hold timers are currently lot-day arithmetic in the engine; exact stage transitions are engine-side. |
| B425 | rules-model | medium | 1 (finance-02-term-loan) | Refinancing currently can bypass the duplicate-id guard and compound a fee; that is a core guard dependency. The UI must show the actual posted fees. |
| B447 | rules-model | medium | 1 (finance-07-collateral-lien) | Release must remain payoff-gated in the engine. |
| B457 | rules-model | medium | 1 (finance-09-warehouse-receipt) | Payoff and release must remain engine-gated. |
| B537 | rules-model | medium | 1 (input-05-biochar) | Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field. |
| B569 | settlement-nav | medium | 1 (land-01-home-place-40) | Crop-share and flex lease settlement rules are engine rules. |
| B577 | rules-model | low | 1 (land-03-hill-quarter-160) | Whether stone, compaction and slope can all be improved, and by how much, is engine design. |
| B590 | rules-model | low | 1 (land-07-field-zones) | Spatial realism gating (`realism_v1`) and the bit-identical `standard` path are engine rules. |
| B593 | persistence-lineage | low | 1 (land-08-field-rotation-history) | Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state. |
| B600 | settlement-nav | low | 1 (land-10-conservation-easement) | Payment posting happens in the Night settlement; the UI displays it. |
| B608 | rules-model | medium | 1 (manure-01-manure-pit) | A field-scout read of pit fill and days-to-full is not currently exposed; the UI uses the barn card until it is. |
| B845 | settlement-nav | medium | 1 (workers-19-landlord-hansen) | Negotiation profiles, rent settlement, clawback and standing math are engine rules. The UX visualizes them. |

## infrastructure-assets (11)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B474 | rules-model | low | 1 (infra-01-ditch) | The service effect from ditch condition to drainage and field access is engine-owned. |
| B478 | rules-model | low | 1 (infra-02-culvert) | The service effects on lane access and drainage are engine-owned. |
| B482 | rules-model | low | 1 (infra-03-lane) | Field-access blocking from lane condition is engine-owned. |
| B484 | scheduler-night | low | 1 (infra-03-lane) | Work-order pause and resume on access must be engine state, not a UI trick. |
| B486 | scheduler-night | low | 1 (infra-04-field-entrance) | Per-field work-order gating from entrance condition is engine-owned. |
| B494 | rules-model | low | 1 (infra-06-gate) | Access gating and theft uplift from gate condition are engine-owned. |
| B497 | rules-model | low | 1 (infra-07-pump) | Pump-dependent order gating before and after dispatch is engine-owned. |
| B505 | rules-model | low | 1 (infra-10-farm-security-controls) | Control pricing, coverage, caps and the deterrence formula are engine-owned. |
| B507 | persistence-lineage | low | 1 (infra-10-farm-security-controls) | Patrol recency and alarm outcomes need persisted state. |
| B508 | tool-contract | low | 1 (infra-10-farm-security-controls) | Duplicate-install refusal and the deterrence cap are engine rules. |
| B512 | rules-model | low | 1 (infra-12-controlled-drainage-outlet) | Tile design (spacing, depth, cost per acre) belongs to the tile drainage feature. |

## info-sensors (9)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B184 | rules-model | medium | 1 (contractors-22-equipment-dealer) | The advice accuracy/bias draw and the conflict representation. |
| B187 | rules-model | medium | 1 (contractors-23-market-analyst) | The accuracy/bias draw and the quality of the generated forecast. |
| B197 | rules-model | medium | 1 (contractors-25-neighbour-coffee) | The advice journal's outcome correlation. |
| B200 | rules-model | medium | 1 (contractors-26-extension-bulletin) | The advice journal's outcome tracking. |
| B726 | rules-model | low | 1 (sensor-02-farm-weather-station) | The exact effect of the station on each downstream decision is a core rule; the UI shows which decisions cite it. |
| B752 | rules-model | high | 1 (water-04-irrigation-window-and-energy) | Sensor noise and advice generation are engine behaviour; the UI only shows confidence. |
| B768 | rules-model | high | 1 (weed-01-weed-seedbank) | The multi-season projection is engine advice; the UI renders it as a forecast. |
| B776 | rules-model | medium | 1 (weed-03-weed-resistance) | The cross-season projection is engine advice. |
| B890 | rules-model | medium | 1 (07-price-forecast-farmer) | Forecast submission limits and retention (`FORECAST_SUBMISSION_LIMIT`). |

## manure-management (9)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1081 | rules-model | medium | 1 (60-flower-cull-compost-farmer) | Compost nutrient content and field application limits come from the soil systems. |
| B606 | rules-model | low | 1 (manure-01-manure-pit) | Setback distances, winter-spread dates and nutrient effects are engine rules; the UI displays them. |
| B611 | rules-model | low | 1 (manure-02-manure-lagoon) | Setback distances, winter dates and nutrient effects are engine rules. |
| B612 | rules-model | low | 1 (manure-02-manure-lagoon) | A field-scout facility read is not exposed today; the UI shows the barn card until it is. |
| B614 | rules-model | low | 1 (manure-03-manure-stockpile) | Setback, winter-spread and nutrient rules are engine; the UI displays them. |
| B619 | rules-model | low | 1 (manure-04-compost-windrow) | Nutrient effect on soil and setback rules are engine; the UI displays them. |
| B621 | rules-model | low | 1 (manure-05-manure-management-plan) | Whether the plan is required or the farm is exempt is a server-side determination. |
| B622 | scheduler-night | low | 1 (manure-05-manure-management-plan) | The Night posting of fees and penalties is server-side; the UI displays the settled figures. |
| B626 | rules-model | low | 1 (manure-06-waste-duty) | Whether disposal compounding applies under a ruleset is engine configuration. |

## programs (9)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B175 | rules-model | medium | 1 (contractors-19-certification-auditor) | Whether the Local CSA program needs an outlet flag is a core/market question; the UI reflects the configured outlets. |
| B404 | rules-model | medium | 1 (equipment-35-grain-dryer) | Dry-matter conservation and shrink rules are engine-side. |
| B681 | settlement-nav | low | 1 (program-01-fsa-arc-plc) | The spot-check mechanics and rejection code, Night payment posting and once-only guards. |
| B684 | scheduler-night | low | 1 (program-02-crp-conservation-reserve) | Spot-check mechanics, Night posting and once-only guards. |
| B697 | rules-model | low | 1 (program-06-feed-disaster-aid) | Whether the pool is replenished is a core rule; the UI only reports the pool it is given. |
| B698 | settlement-nav | low | 1 (program-07-grazing-disaster-aid) | Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned. |
| B702 | rules-model | high | 1 (program-08-eqip-cost-share) | CRP enrollment state belongs to the CRP program; the UI reads it for the conflict check. |
| B703 | rules-model | medium | 1 (program-08-eqip-cost-share) | Field conservation condition is derived by the environmental systems; the UI displays it. |
| B996 | persistence-lineage | medium | 1 (39-specialty-contract-farmer) | Persisted document-filing state and multi-year programme contracts depend on the core contract model. |

## water-rights (9)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B582 | rules-model | medium | 1 (land-04-irrigated-120) | The setback and water permit rules around the pivot are engine and community rules. |
| B742 | rules-model | low | 1 (water-02-river-surface-right) | Source-selection ordering (cost, reliability, id) is engine logic; the UI only explains the outcome. |
| B743 | rules-model | low | 1 (water-02-river-surface-right) | Setback distances and burst events are engine rules. |
| B746 | rules-model | low | 1 (water-03-water-right-acquisition) | Expiry arithmetic and the year boundary are engine rules. |
| B747 | rules-model | low | 1 (water-03-water-right-acquisition) | Feasibility gate order and rejection codes are engine rules; the UI maps them to sentences. |
| B751 | rules-model | high | 1 (water-04-irrigation-window-and-energy) | Pivot uniformity math and variable-irrigation factors are engine rules. |
| B759 | rules-model | medium | 1 (water-06-tile-drainage-system) | The soil-water interaction between drainage and irrigation is engine math. |
| B762 | rules-model | low | 1 (water-07-pivot-irrigation-field-seam) | Feasibility gate order and rejection codes are engine rules. |
| B765 | rules-model | low | 1 (water-07-pivot-irrigation-field-seam) | The budget view's data is engine state; the UI only presents it read-only. |

## drying (8)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B083 | rules-model | medium | 1 (automation-06-grain-dryer-controller) | Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules. |
| B1000 | rules-model | medium | 1 (40-malting-barley-settlement-farmer) | Lab sampling turnaround and drying physics are engine rules. |
| B131 | rules-model | medium | 1 (contractors-05-custom-baling) | Hay-curing, moisture and spoilage math, and whether a baling hire produces real feed inventory, are engine-owned; the UX can only promise that whatever happens is shown honestly. |
| B211 | rules-model | medium | 1 (crops-03-soybean) | The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile. |
| B356 | rules-model | medium | 1 (equipment-20-baler-hay-equipment) | A moisture-test verb and pre-bale moisture signal must come from the engine; if they are not live, show post-bale moisture and quality as read-only feedback instead of a fake gauge. |
| B403 | tool-contract | medium | 1 (equipment-35-grain-dryer) | The automation purchase schema may not carry dryer-specific targeting; that is a core schema dependency. |
| B728 | rules-model | medium | 1 (sensor-03-rain-gauge) | Moisture and forecast truth belong to the probe and station; this prompt only points at them. |
| B917 | rules-model | medium | 1 (14-moisture-shrink-drying-farmer) | Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount. |

## insurance (8)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B027 | rules-model | medium | 1 (animals-01-layer-hen) | Natural HPAI draws and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with indemnity and a blocked-sale state. |
| B1113 | scheduler-night | medium | 1 (68-noncrop-insurance-claim-farmer) | Night posting of the indemnity is a finance-system behavior. |
| B1119 | scheduler-night | medium | 1 (70-revenue-protection-guarantee-farmer) | Night posting and policy year scoping are finance-system rules. |
| B138 | tool-contract | medium | 1 (contractors-07-custom-tillage) | Conservation-plan rules beyond "no-till refuses" would need core policy design. |
| B207 | rules-model | medium | 1 (crops-02-corn-early) | Insurance and prevented-planting rules; the UI can explain them but cannot invent coverage the engine does not model. |
| B428 | rules-model | medium | 1 (finance-03-crop-insurance-policy) | Legacy and live deadline dates have differed (15/137/200 versus 74/196/227); the UI must display the live policy dates only. |
| B985 | rules-model | medium | 1 (35-contract-default-appeal-farmer) | What an appeal legally restores is engine policy; the UI must describe it exactly. |
| B987 | rules-model | medium | 1 (36-roll-cancel-force-majeure-farmer) | Which events qualify as force majeure is engine policy. |

## machinery-repair (8)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B001 | rules-model | high | 11 (equipment-17-chisel-plow-12ft, equipment-18-field-cultivator-15ft +9) | Repair quotes, downtime and auction economics are engine numbers. |
| B013 | rules-model | high | 2 (equipment-12-milking-parlor, equipment-14-planter-8row) | Repair quotes, downtime, auction fees and depreciation are engine economics. |
| B328 | rules-model | high | 1 (equipment-11-tmr-mixer) | Diesel pricing, maintenance cost, repair downtime and auction economics are engine numbers; the UI displays the final amounts. |
| B336 | rules-model | medium | 1 (equipment-13-bulk-milk-tank) | Auction fees, depreciation and repair quotes are engine economics. |
| B343 | tool-contract | high | 1 (equipment-15-planter-16row) | Repair quotes, downtime, contractor rates and auction economics are engine numbers. |
| B489 | rules-model | medium | 1 (infra-04-field-entrance) | Resume-on-repair must be engine state, not a browser assumption. |
| B572 | rules-model | medium | 1 (land-02-river-bottom-80) | Whether tile blowouts occur by probability and how repair cost is set are engine rules. |
| B739 | rules-model | medium | 1 (water-01-domestic-well) | Burst occurrence, repair window and setback distances are engine rules. |

## automation (6)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B090 | rules-model | medium | 1 (automation-08-generator-auto-transfer) | Load calculations come from the automation asset loads. |
| B091 | rules-model | low | 1 (automation-09-security-camera) | Theft-event generation, the final deterrence clamp and condition-decay arithmetic are engine-owned; the UI can only present the disclosed factor and history. |
| B093 | rules-model | low | 1 (automation-09-security-camera) | The camera's Night effect is notice-only; making the camera directly reduce theft would be an engine change. |
| B513 | rules-model | medium | 1 (infra-12-controlled-drainage-outlet) | If automation rules are engine assets, exposing them is part of the automation feature; the UI must not invent a rule the engine cannot run. |
| B724 | rules-model | medium | 1 (sensor-01-soil-moisture-probe) | Whether a sensor can be resold or reassigned is a core capability; the UI exposes it only if it exists. |
| B812 | rules-model | high | 1 (workers-07-milker) | The robotic milker's internal automation effects are engine-side; the UX shows status and schedule only. |

## competitor-arena (6)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1046 | rules-model | medium | 1 (52-land-auction-farmer) | Reserve derivation from soil and commodity cycle, and neighbour bid generation, are engine logic. |
| B116 | rules-model | high | 1 (competitor-02-npc-orchard) | Basis formation, NPC seeded economics and arena advancement are core/runner-owned; the UI reads what the arena publishes. |
| B120 | rules-model | high | 1 (competitor-04-npc-willow) | NPC seeded economics, apiary supply pressure and arena advancement are core/runner-owned; the UI reads the published channel data. |
| B121 | settlement-nav | low | 1 (competitor-04-npc-willow) | Honey and pollination settlement are engine mechanics; the UI presents outcomes rather than recomputing them. |
| B574 | rules-model | medium | 1 (land-02-river-bottom-80) | Neighbour auction bid behaviour is engine-driven. |
| B588 | rules-model | medium | 1 (land-06-dads-place-240) | Neighbour bidders and parcel-level profit are engine behaviour; the UI reports them, it does not invent them. |

## pests (6)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B228 | rules-model | medium | 1 (crops-07-sunflower) | Shared pathogen pressure between sunflower and dry bean. |
| B239 | rules-model | medium | 1 (crops-10-dry-bean) | The shared Sclerotinia pathogen model across sunflower and dry bean. |
| B344 | rules-model | high | 1 (equipment-16-pull-type-sprayer-60ft) | The exact pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned. |
| B648 | rules-model | low | 1 (pest-02-soybean-aphid) | Buyer pricing of the settled lot across outlets. |
| B769 | rules-model | low | 1 (weed-01-weed-seedbank) | Resistance feedback from sprays is engine state. |
| B775 | tool-contract | low | 1 (weed-03-weed-resistance) | Tool economics and stage legality are engine rules. |

## agronomy (5)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B214 | persistence-lineage | medium | 1 (crops-04-winter-wheat) | Vernalization gating and cross-year stand persistence in the engine. |
| B254 | rules-model | medium | 1 (crops-14-alfalfa) | Per-cut GDD windows and stand-age decay must keep coming from the engine (`alfalfaStandAgeFactor`, `alfalfaForageStageForGdd`); the UI can only display them. |
| B596 | rules-model | high | 1 (land-09-flower-field-zones) | GDD targets and per-zone advancement for flower crops are engine phenology. |
| B640 | rules-model | medium | 1 (pest-01-corn-rootworm) | Rootworm pressure math, degree-day accumulation and the 550-degree-day band (advisory-only today). |
| B655 | rules-model | medium | 1 (pest-05-fusarium-head-blight) | Pressure math, flowering-stage gating and the 400-degree-day band (advisory-only today). |

## field-history (5)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B256 | rules-model | medium | 1 (crops-14-alfalfa) | The rotation quality bonus is engine-side; the UI can only preview it once it is exposed. |
| B269 | persistence-lineage | high | 1 (crops-18-corn-soybean-rotation-seam) | Field history persistence beyond the current four-season window and the rotation acceptance/bonus are server-side state. |
| B441 | persistence-lineage | medium | 1 (finance-06-forward-marketing-contract) | Cross-year delivery deadlines must be visible for open contracts. |
| B547 | persistence-lineage | medium | 1 (input-08-crop-protection) | Label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned. |
| B665 | persistence-lineage | medium | 1 (pest-08-waterhemp) | Seedbank and resistance models, carryover plant-back windows. |

## housing-grazing (4)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1034 | rules-model | medium | 1 (49-machinery-auction-farmer) | Hammer formation from book, condition, hours, age and seeded noise is engine logic; the UI shows an estimate range. |
| B109 | rules-model | high | 1 (certification-04-grass-fed) | Pasture and grazing state come from the engine's land and livestock systems; the UI reads the existing pasture view rather than inventing one. |
| B490 | tool-contract | medium | 1 (infra-05-fence) | Pasture-assignment refusal and theft uplift from fence condition are engine-owned. |
| B700 | rules-model | medium | 1 (program-07-grazing-disaster-aid) | Pasture condition is derived from the environmental systems; the UI shows what they publish. |

## predation (4)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B029 | rules-model | medium | 1 (animals-01-layer-hen) | Predation modelling and pasture state come from the environmental systems. |
| B054 | rules-model | medium | 1 (animals-08-guardian-dog) | The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula. |
| B055 | rules-model | high | 1 (animals-08-guardian-dog) | Wildlife pressure, predator presence and landscape siting come from environmental systems. |
| B492 | rules-model | medium | 1 (infra-05-fence) | Breakout and predation outcomes need engine state and a recovery path. |

## wildlife (4)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B779 | rules-model | low | 1 (wildlife-01-deer) | Observation noise and expiry are engine rules; the UI shows age and confidence. |
| B784 | settlement-nav | low | 1 (wildlife-02-goose) | Crop damage reaching the lot is engine settlement. |
| B787 | settlement-nav | low | 1 (wildlife-03-crow) | Stand-loss and lot-quality settlement are engine rules. |
| B790 | settlement-nav | low | 1 (wildlife-05-rabbit) | Crop and lot damage settlement are engine rules. |

## market-rhythm (3)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B1097 | rules-model | medium | 1 (64-flower-holiday-demand-farmer) | Market report notice cadence is a market-system setting. |
| B867 | rules-model | high | 1 (02-report-day-announcement-farmer) | The nightly market-rhythm advance and the seeded bounded step that move the close (`engine/market-rhythm.ts`). |
| B871 | rules-model | high | 1 (03-cash-bid-weight-advice-farmer) | The seeded noisy bid generation and the weight-class advice engine (`engine/market-rhythm.ts`). |

## markets (3)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B863 | rules-model | high | 1 (01-seasonal-price-path-farmer) | The seeded mean-reverting path and seasonal factor that set the evening close (`engine/markets.ts#seasonalMarketFactor`); the UI can display them but cannot create them. |
| B895 | settlement-nav | high | 1 (09-futures-margin-liquidation-farmer) | The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced (`engine/markets.ts`, `engine/market-system.ts`). |
| B898 | settlement-nav | medium | 1 (09-futures-margin-liquidation-farmer) | Delivery and physical-settlement rules, if futures ever go to delivery. |

## perennial-blocks (3)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B019 | rules-model | low | 2 (perennial-02-vineyard-grape, perennial-03-peach-orchard) | The bearing-age gate and horizon are engine rules. |
| B630 | rules-model | low | 1 (perennial-01-apple-orchard) | Whether a block can bear within a run is set by the bearing-age rule and the horizon. |
| B636 | rules-model | low | 1 (perennial-04-cherry-orchard) | The five-year bearing gate and horizon are engine rules. |

## market-system (2)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B875 | rules-model | high | 1 (04-price-spike-event-farmer) | The seeded event roll that creates a spike and the magnitude ceiling that bounds it (`engine/market-system.ts`, `engine/events.ts`). |
| B907 | rules-model | high | 1 (12-limit-order-price-provenance-farmer) | The fill engine that matches resting orders against the daily close and settles them (`engine/market-system.ts:1539`). |

## facade (1)

| Item | Sub | Conf | Reports | Bullet |
|---|---|---|---|---|
| B717 | rules-model | low | 1 (seams-09-collateral-lien-rating-solvency) | The overnight compounding of distress fees is a core rule; the UI shows the accrued total it is given. |

