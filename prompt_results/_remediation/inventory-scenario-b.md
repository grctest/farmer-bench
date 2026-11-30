# Scenario B — OPEN findings inventory (second alphabetical half)

Coverage: **61 result folders** — alphabetical positions 61–121 of 121 (`large-crew-multi-foreman-farmer` → `worker-safety-ppe-farmer`) directly under `prompt_results/agent-readiness-v6/`. No nested subfolders exist in this half. Cross-cutting `README.md` and `V6-REMEDIATION-PLAN.md` were read. All `README.md`, `findings-and-fixes.md`, `verification.md` and stage-*.md files were scanned; findings were taken from "Still open" sections plus F08-02 (open per README/stages/verification but omitted from the findings "Still open" table).

Folders covered: `large-crew-multi-foreman-farmer`, `lender-covenant-collateral-farmer`, `lime-ph-farmer`, `liquidity-manager-farmer`, `maintenance-shop-farmer`, `manure-nutrient-plan-farmer`, `metered-export-outage-lien-farmer`, `milk-component-scc-farmer`, `mineral-copper-safety-farmer`, `minimum-input-flower-farmer`, `mixed-flower-oilseed-farmer`, `movement-certificate-farmer`, `negotiated-sale-and-lease-marketer-farmer`, `neighbour-standing-complaint-farmer`, `nitrogen-mrtn-steward-farmer`, `non-crop-asset-insurance-farmer`, `npc-competitor-benchmark-farmer`, `owner-injury-hired-cover-farmer`, `paid-information-portfolio-farmer`, `pasture-grazing-lease-farmer`, `perennial-orchard-vineyard-farmer`, `planting-window-farmer`, `pollination-service-apiary-farmer`, `postal-notice-compliance-farmer`, `precision-agronomy-farmer`, `preventive-herd-health-farmer`, `price-forecast-marketer-farmer`, `processing-auction-market-farmer`, `pure-tenant-farmer`, `ration-fcr-farmer`, `records-logbook-farmer`, `regenerative-no-till-cover-crop-farmer`, `reputation-as-collateral-farmer`, `resilient-power-automation-farmer`, `risk-first-insurance-farmer`, `root-crop-storage-farmer`, `rotation-planner-farmer`, `routine-procedures-farmer`, `seasonal-hiring-farmer`, `seed-production-farmer`, `seed-supply-refuge-farmer`, `seedbed-plant-population-farmer`, `small-ruminant-sheep-lamb-farmer`, `solo-diy-farmer`, `specialist-consultant-second-opinion-farmer`, `species-chore-steward-farmer`, `spray-ticket-writer-farmer`, `sprayer-hygiene-farmer`, `supplier-standing-shock-hedger-farmer`, `swine-pork-farmer`, `tax-aware-farmer`, `three-enterprise-shared-capacity-farmer`, `tile-drainage-farmer`, `transplant-nursery-farmer`, `value-added-direct-marketing-farmer`, `variety-selection-farmer`, `verification-ready-farmer`, `vertebrate-pest-farmer`, `weed-program-farmer`, `welfare-premium-farmer`, `worker-safety-ppe-farmer`.

Counts: **147 OPEN findings** (as reported) → **31 unique root-cause clusters (SC-B001–SC-B031)**. Severity of member findings: 18 High, 12 Critical-adjacent High covered under cluster severity, 60 Medium, 55 Low, 9 Economic; 1 not-a-defect (V-04). Of the 147, **9 findings across 8 clusters are ALREADY-FIXED in current source** and 3 are partially fixed. Excluded: Resolved / Now-fixed / Verified-working / Re-verified-functional / Not-a-finding / Evidence-chain sections. Statuses are quick symbolic source checks against `src/`, not runtime probes.

## Recurring root-cause clusters

- **SC-B004 — Dormant/no-caller helpers** — 15 findings.
- **SC-B014 — Advisory gate not enforced / needs opt-in policy** — 15 findings.
- **SC-B006 — Observation/alerts incomplete (missing enablingTool/readout)** — 14 findings.
- **SC-B009 — Persona economics not evidenced (no fixed-seed driver)** — 14 findings.
- **SC-B001 — Caller-controlled authority echoed as ignored / unvalidated** — 11 findings.
- **SC-B005 — Information/advice has no settled payoff** — 8 findings.
- **SC-B015 — Harvest/quality context dropped; memo-substring correlation** — 8 findings.
- **SC-B018 — Verification/rankability evidence binding** — 7 findings.
- **SC-B002 — Caller-declared identity/structure bypasses gate** — 6 findings.
- **SC-B016 — Care/welfare stamp & inventory-minting gaps** — 6 findings.

## Findings

### SC-B001 — Caller-controlled economics/flags admitted then ignored or used unvalidated (High)

- Status: CONFIRMED-OPEN (report source-verified; spot-checked `labor.ts:501-534`, `tax.ts:189-215`, `leases.ts:982-1100`, `negotiation.ts:408`)
- Source: tools/registry/labor.ts:501-534; engine/tax.ts#validateTaxElection:189-215; tools/registry/leases.ts:976-1100; engine/negotiation.ts#submitNegotiationOffer:408; tools/registry-work-order-planting.ts; tools/registry/work-orders.ts; engine/livestock-nutrition.ts#assessCopperRisk:615/#assessCopperPoisoning:503; tools/registry/finance.ts#previewCalibration:622,1158; tools/registry/compliance.ts:537-540; tools/registry/observability.ts#getReplantAdvice; input-market.ts#seedOrderRefugeCheck; tools/registry-work-order-activation.ts#activateWorkOrder
- Report fix: "Clamp declared reliability/no-show to the selected candidate ... and echo ignored overrides in `ignoredArgs`"; "Either add a bounded public election tool ... or document the what-if keys as pure validation"; "Build `ignoredArgs` from actually-unused keys only"; "Ignore caller `plantingDay` for the verdict, or label it `whatIf`"; "source `dailyPenaltyCents`/`capCents` from the published `COMPLIANCE_FILING_REQUIREMENTS` entry and echo caller-supplied values in `ignoredArgs`"
- Recommendation: One authority per concept: reject or echo caller prices/capacities/attestations/dates/flags in `ignoredArgs` and derive from state. Extend clamping (skill already capped) to reliability/no-show; scope preview seed from `context.seed`; compute copper risk once in handler and pass same object to read + commit.
- Also seen in: lime-ph-farmer (LP-03), manure-nutrient-plan-farmer (MF-03), planting-window-farmer (V28-02), pure-tenant-farmer (F20-03), pasture-grazing-lease-farmer (F2), seasonal-hiring-farmer (H-02), tax-aware-farmer (TAX-01), seed-production-farmer (SP-01), variety-selection-farmer (VS-04), mineral-copper-safety-farmer (MN-02), price-forecast-marketer-farmer (PFM-04). **Cross-half: matches SC-A003** (caller-controlled authority/trust boundary).

### SC-B002 — Caller-declared identity/structure bypasses a state-derived gate (High)

- Status: CONFIRMED-OPEN (verified: storage.ts:1924-2122 persists caller clampCondition; community.ts:510 omission; sales.ts:774 clamp; sprayer-hygiene.ts:117-122 siteId; power-system.ts no machine check; markets.ts:1089-1133 first-herd `find`)
- Source: tools/registry/storage.ts#store_root_crop:1924-2122; engine/market-sale-paths.ts; tools/livestock/registry-livestock-sales.ts:764-774; engine/sprayer-hygiene.ts#notifyPollinators/#registerSprayer:174-199; tools/registry/sprayer-hygiene.ts:117-122; tools/work-order-label-checks.ts:459-461; tools/registry/community.ts:510; tools/registry/markets.ts:1089-1133; input-schema-fallbacks.ts:768,725
- Report fix: "Require a persisted clamp/ventilation structure or a posted protection cost before accepting `protected`, or derive the condition from structure state and ignore caller labels"; "Pass head-weighted `milkTankTempC` unclamped to `milkAndBlock`"; "Validate `apiaryId` against `state.apiary`/accepted apiary contracts"; "Require a delivered/identifiable machine id; emit `UNKNOWN_MACHINE`"; "derive the legal buffer from neighbour geometry"; "pass the resolved lot ... matching `trade_with_neighbour`"; "Accept `herdId`/`herd_id` via `stringArgAny`, require species/head match, return `UNKNOWN_ID`"
- Recommendation: Make every advertised class/identity state-derived: require persisted structure/asset/neighbour geometry, reject invented ids through `UNKNOWN_APIARY`/`UNKNOWN_MACHINE`/`UNKNOWN_ID`, pass the resolved lot to all sale gates, and stop clamping temperatures before a safety gate.
- Also seen in: root-crop-storage-farmer (F24-01), sprayer-hygiene-farmer (M-36-1, H-36-1), spray-ticket-writer-farmer (T-04), milk-component-scc-farmer (MC-01), processing-auction-market-farmer (PA-01), neighbour-standing-complaint-farmer (NSC-01, gate-bypass half). **Cross-half: matches SC-A003 / V6-R1 trust boundary**.

### SC-B003 — What-if/hypothetical response shape identical to recorded status (Medium) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `finance.ts:1330-1359` emits `basis:'hypothetical'|'recorded'` plus split `recorded:`/`hypothetical:` sub-objects)
- Source: tools/registry/finance.ts#get_lender_status:1096-1129,1174+; input-schema-fallbacks.ts:584-592
- Report fix: "Emit `basis:'hypothetical'` and split `recorded` vs `whatIf` sub-objects, mirroring `request_credit`'s `ignoredArgs` convention."
- Recommendation: No change required; confirm with a seeded what-if probe that `openBreaches:0` cannot clear a recorded breach.
- Also seen in: liquidity-manager-farmer (V34-02). **Cross-half: matches SC-A003**.

### SC-B004 — Dormant/no-caller helpers and unwired seams (Medium)

- Status: CONFIRMED-OPEN (verified: `owner-lifecycle.ts:165` definition-only; `non-crop-insurance.ts:264` only re-exports; `labor.ts` no caller for feedForGainKg)
- Source: engine/nutrient-timing.ts#nitrateCreditDecay:126; engine/livestock-ration.ts#gainPerKgFeed; engine/calibrated-livestock.ts#feedForGainKg:96; engine/non-crop-insurance.ts#underwriterInspection:264-286; engine/owner-lifecycle.ts#requiredHiredCoverageShare:165; engine/manure-management.ts:298-357; tools/registry-work-order-lime.ts; engine/care.ts#herdIsNeglected:326; engine/field-history.ts#plantingRotationQuality:567; engine/sprayer-hygiene.ts#residueTestFromLot:314; tools/registry/sprayer-hygiene.ts:86; engine/value-added-processing.ts; tools/registry/storage.ts
- Report fix: "Call `nitrateCreditDecay` from `authoritativeCreditedNRecommendation` ... or delete the helper"; "wire `underwriterInspection` into policy purchase/renewal ... expose an `inspect_policy` enabling tool"; "call `requiredHiredCoverageShare` from `advanceOwnerIllnessNight`"; "Wire the helpers into `sweepMmpDeadlines` ... or label them advisory-only"; "add `legal: {type:'boolean'}` to a declared `schemaWithExtraArgs`"
- Recommendation: Integrate, never delete: wire canonical helpers into one live caller each (Night pass or public handler) with a state-derived dedupe key; otherwise mark advisory-only in `lat.md` and drop the public re-export.
- Also seen in: nitrogen-mrtn-steward-farmer (V29-01), ration-fcr-farmer (RF-04), swine-pork-farmer (F13-01), non-crop-asset-insurance-farmer (INS-02), owner-injury-hired-cover-farmer (F107-01), manure-nutrient-plan-farmer (MF-02), lime-ph-farmer (LP-04), species-chore-steward-farmer (F5), rotation-planner-farmer (R-05), sprayer-hygiene-farmer (L-36-8, M-36-3, L-36-9), negotiated-sale-and-lease-marketer-farmer (F108-01), seedbed-plant-population-farmer (SP-04), pasture-grazing-lease-farmer (F1). **Cross-half: matches SC-A002** (heterogeneous single-instance gaps) and V6-R3 (wire dormant helpers).

### SC-B005 — Information/advice/standing has no settled payoff (High)

- Status: CONFIRMED-OPEN (source-verified; fidelity multipliers only reach observation: `observe.ts:2802-2808`, `quote.ts:71`)
- Source: tools/registry/info-economy.ts:962; engine/marketing-plan.ts#forecastCalibrationReport:402/#evaluateMarketingPlan:228; engine/market-rhythm.ts#supplyShockReadContext:195-224; engine/market-rhythm.ts#weightClassAdvice:155; engine/consultation.ts#requestConsultation:389-403; tools/registry/consultation.ts:210-212; tools/registry/market-input-quote.ts:80-88; engine/input-market.ts:624-632; tools/registry/varieties.ts
- Report fix: "add a decision tool (e.g. `apply_market_information`) ... that reads the fidelity multipliers and posts one bounded, state-priced sale-timing/input change"; "Add a state-derived `forecastSkillPct` consumed by a bounded spot-timing seam alongside `adviceSalePriceMultiplier`"; "apply `reputationServiceFeeMultiplier` for nutritionist and agronomist bookings"; "pass `stockUnits` and `availabilityPct` to `supplierOrderFill`, mirroring `placeInputOrder`"
- Recommendation: Add one settlement bridge that consumes the already-computed skill/fidelity/standing multipliers into a bounded ledger posting; otherwise publish `advisoryOnly:true` so agents cannot mistake a read for an edge.
- Also seen in: paid-information-portfolio-farmer (F110-01), precision-agronomy-farmer (F08-02), price-forecast-marketer-farmer (PFM-02, PFM-09), processing-auction-market-farmer (PA-02), reputation-as-collateral-farmer (REP-01), supplier-standing-shock-hedger-farmer (SUP-01), variety-selection-farmer (VS-01). **Cross-half: matches SC-A004, SC-A005, SC-A029** (reputation multiplier unwired).

### SC-B006 — Observation/alerts incomplete (missing enablingTool or dedicated readout) (Medium)

- Status: CONFIRMED-OPEN (verified: no `assessedPenaltyCents` anywhere; finance.ts:696 gating; `finance.ts` what-if; spray-ticket no trial source)
- Source: finance/payroll-night.ts#payrollPenaltyNight; tools/registry/finance.ts:696; engine/strip-trials.ts:175,312-329; engine/routine-husbandry.ts:19,268; tools/registry/species-husbandry.ts:95,595; engine/transplants.ts:261; engine/value-added-processing.ts:1419-1432; engine/observability.ts:701-847; tools/registry/labor.ts:1522; engine/labor-management.ts:229,283; engine/policy-opportunities.ts; engine/herd-work.ts:86-95,438-450
- Report fix: "Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`"; "add a `stripTrialAlerts` source ... with `enablingTool:'get_trial_results'`"; "Replace the count with a bounded projection of `speciesChoreAlerts(state)`"; "add `requires`/`enablingTool` to `transplantAlerts`"; "Publish a pending-expiry alert ... with `enablingTool:'sell_direct'`"; "add a `get_labour_reserve_status` read"
- Recommendation: Every blocking gate gets a pre-sale readout carrying `enablingTool` and freshness; alerts carry enabling tools and deadlines; add dedicated readouts for hidden debt/penalty/reserve state.
- Also seen in: large-crew-multi-foreman-farmer (CRE-04), maintenance-shop-farmer (MSH-06), precision-agronomy-farmer (F08-03), routine-procedures-farmer (RP-02), species-chore-steward-farmer (F2, F4), transplant-nursery-farmer (F102-02), value-added-direct-marketing-farmer (F10-03), nitrogen-mrtn-steward-farmer (V29-02), seasonal-hiring-farmer (H-04), worker-safety-ppe-farmer (WSP-7), preventive-herd-health-farmer (PHH-8), seedbed-plant-population-farmer (SP-01), solo-diy-farmer (SOLO-05). **Cross-half: matches SC-A006** (observation/alerts incomplete).

### SC-B007 — Sale/withdrawal gate bypass provenance divergence (High)

- Status: CONFIRMED-OPEN (verified `community.ts:510` still calls `neighbourSaleBlock(state, lot.productId)` without lot; `livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP` attribution divergence)
- Source: tools/registry/community.ts:510; engine/community.ts:353; engine/livestock-nutrition.ts#applyCopperPoisoning:681-786; engine/livestock-sale-gate.ts#livestockSaleGate:400-416
- Report fix: "pass the resolved lot and seed at `deliver_to_coop`: `neighbourSaleBlock(state, lot.productId, lot, context?.seed)`"; "Document divergence in the read tool and ... return `attributionCapped` in the gate result"
- Recommendation: Thread persisted `sourceHerdIds`/lot identity into every outlet's withdrawal predicate and return `attributionCapped`/`TRACEABILITY_INCOMPLETE` rather than falling back to same-species matching.
- Also seen in: neighbour-standing-complaint-farmer (NSC-01), mineral-copper-safety-farmer (MN-01). **Cross-half: matches SC-A012** (sale gate uses fallback instead of lineage).

### SC-B008 — Spoilage check missing from authoritative finished-good gate (High) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `value-added-processing.ts:427-436` — `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` on `batch.spoiled` with return type `FinishedGoodSaleBlockWithSpoilage`)
- Source: engine/value-added-processing.ts#finishedGoodSaleGate:427-436; tools/registry/markets-specialty.ts:994-995; engine/market-system.ts:1185
- Report fix: "Add a spoilage guard (or route through one authoritative gate with a spoilage block) before settlement in the specialty path"; "Move the `batch.spoiled` check into `finishedGoodSaleGate` as an `EXPIRED_PRODUCT` block ... and delete the two handler-level duplicates"
- Recommendation: No source change; verify with a seeded spoiled-lot probe across all outlets and remove handler-level duplicates if still present.
- Also seen in: value-added-direct-marketing-farmer (F10-01, F10-02). **Cross-half: matches SC-A012** (provenance/spoilage gate authority).

### SC-B009 — Persona economics not evidenced (no fixed-seed driver) (Medium)

- Status: NEEDS-VERIFICATION (evidence gap, not a code defect; needs a seeded persona run)
- Source: runner/scripted.ts#runScriptedFarmYears; tools/registry/profit-levers.ts#profitLeversToolEntries; docs/reference/scripted-year-baseline.json#lensCounterfactuals; runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS; engine/perennial-blocks.ts:44-92,477; runner/lifecycle-drivers-environmental.ts:1072,1592
- Report fix: "Add a seed-1 two-foreman/eight-hand driver with a positive NAV assertion"; "Add a seed-1 no-hire driver with asserted positive NAV"; "Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon"; "Publish a fixed-seed milk-quality lens with a reviewed floor"
- Recommendation: DOC-ONLY / evidence gate: publish seeded persona drivers and reviewed margin bands or disclose as unverifiable; do not invent constants. For F17-01 make an explicit product decision (disclosure vs fast-bearing variant).
- Also seen in: large-crew-multi-foreman-farmer (CRE-01), solo-diy-farmer (SOLO-01), lender-covenant-collateral-farmer (E-43-1), resilient-power-automation-farmer (E-39-1), milk-component-scc-farmer (MC-04), mineral-copper-safety-farmer (MN-03), movement-certificate-farmer (MV-04), processing-auction-market-farmer (PA-03), records-logbook-farmer (E-38-1), routine-procedures-farmer (RP-04), seed-supply-refuge-farmer (L-64-4), tile-drainage-farmer (M-63-2), weed-program-farmer (E-41-1), price-forecast-marketer-farmer (PFM-08), perennial-orchard-vineyard-farmer (F17-01). **Cross-half: matches SC-A004** (persona economics not evidenced).

### SC-B010 — Array-length / reusable IDs and non-domain cap faults (Medium)

- Status: CONFIRMED-OPEN (report source-verified; no fix landed)
- Source: engine/automation-assets.ts:172; engine/transplants.ts#raiseTransplants:160; tools/registry/housing.ts:822; engine/housing.ts:403-404; routine-husbandry.ts:257,261
- Report fix: "Use a canonical monotonic sequence id (as `credit_request_seq`) rather than array length"; "derive the id from a monotonic high-water counter on `TransplantState`"; "Check the cap ... and return a domain `RECORD_CAP_EXCEEDED` result before mutation"; "include `yearIndex`/`herdId` in ids"
- Recommendation: One ID namespace with monotonic high-water counters; return domain `RECORD_CAP_EXCEEDED` instead of thrown `TypeError`; include herd/year in procedure ids.
- Also seen in: resilient-power-automation-farmer (M-39-3), transplant-nursery-farmer (F102-03), pasture-grazing-lease-farmer (F3), routine-procedures-farmer (RP-03). **Cross-half: matches SC-A002 / V6-R2 unique IDs.**

### SC-B011 — Stale symbol paths / doc-citation drift (Low) (DOC-ONLY)

- Status: CONFIRMED-OPEN (doc-only; tool behavior unchanged)
- Source: tools/registry/finance.ts#financeToolEntries (file_acreage_report); engine/livestock-husbandry.ts header; tools/livestock/apiary.ts#apiaryToolEntries:44-46; engine/chain-audit.ts:105,115
- Report fix: "Update the prompt/doc map to current owners using narrow symbol links"; "no source change; keep cross-links in `lat.md/compliance-trade.md`"
- Recommendation: DOC-ONLY: correct prompt/`lat.md`/tool descriptions to live symbol paths; no state-mutating source change.
- Also seen in: planting-window-farmer (V28-03), welfare-premium-farmer (WP-05), pollination-service-apiary-farmer (F100-03), verification-ready-farmer (V-04, not-a-defect). **Cross-half: matches SC-A001** (stale symbol paths).

### SC-B012 — Flowering heat rule has no flower branch (Medium)

- Status: CONFIRMED-OPEN (report source-verified)
- Source: engine/crop-zones.ts#floweringHeatGroup:1391-1414; engine/flower-quality.ts#flowerHarvestGrade
- Report fix: "add flower branches in `floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `flower-quality.ts#flowerHarvestGrade`"
- Recommendation: Add flower branches and feed the graded price so hot bloom changes realized grade.
- Also seen in: minimum-input-flower-farmer (AUD-02), mixed-flower-oilseed-farmer (AUD-02). **Cross-half: matches SC-A017 exactly.**

### SC-B013 — Missing dedicated NAV bucket / resale recompute (Low)

- Status: CONFIRMED-OPEN (report source-verified)
- Source: engine/scoring.ts#lotNavLines; engine/state/nav.ts; engine/scoring-nav-helpers.ts; engine/finance.ts:706; engine/power-system.ts#generatorBurnForNight:203; engine/ancillary-income.ts#ancillaryIncomeCents:55
- Report fix: "add a flower NAV line ... keyed on `isFlowerLot`"; "add a certified-seed NAV line ... keyed on `seedLot.specialtyIdentity`"; "Call `withRecomputedResale` wherever event damage writes condition"; "add an `enterpriseId`/work-order key to the shared-asset use record and an allocation helper"
- Recommendation: Key NAV buckets on lot identity and recompute resale on condition change; add an `enterpriseId` tag on shared-asset draws with balanced attributed debits.
- Also seen in: mixed-flower-oilseed-farmer (MX-07), seed-production-farmer (SP-02), maintenance-shop-farmer (MSH-12), three-enterprise-shared-capacity-farmer (F105-01). **Cross-half: matches SC-A005 / V6-R5 (NAV completeness).**

### SC-B014 — Advisory-only gate not enforced / needs opt-in policy (High)

- Status: CONFIRMED-OPEN (verified: no `INCOMPLETE_TICKET`/`ticketPolicy`; `field-history.ts:107` pure; no refuge gate caller; species interval same-tick only)
- Source: engine/field-history.ts#rotationAcceptance:107; tools/registry-work-order-planting.ts#createPlantingWorkOrder; tools/registry-work-orders.ts#createSprayWorkOrder:1524-1549; engine/spray-ticket-terms.ts#scoreSprayTicketInstruction:125; engine/scheduler/index.ts#runScheduler; engine/field-history.ts#rotationDiversityIndex:161; engine/wildlife.ts#recordWildlifeObservation:725-745; engine/input-market.ts:1101-1140,902; tools/registry/finance-tax.ts; engine/crop-plan.ts; engine/specialty-contracts.ts#seedSkuGateMet:592-602; tools/registry-work-order-planting.ts
- Report fix: "add an opt-in `rotationPolicy` ... returning `ROTATION_REJECTED`"; "add an opt-in `ticketPolicy` check ... return `INCOMPLETE_TICKET` with a `spray_field` enabling hint"; "re-evaluate the cutoff in `runScheduler` at activation and each advance; on breach pause with `STOP_RULE_BREACHED`"; "Gate damage on an installed, efficacious control"; "Call `seedOrderRefugeCheck` ... at planting activation and return `REFUGE_SHORTFALL`"; "Recompute the supported-deduction ceiling at Night from `taxElectionState`"
- Recommendation: Add opt-in strict modes that refuse before inventory/cash mutation while keeping advisory mode for comparability; fail closed when required evidence is absent, with an enabling tool and result code registered in `TOOL_RESULT_CODES`.
- Also seen in: rotation-planner-farmer (R-01, R-03, R-04), spray-ticket-writer-farmer (T-01, T-02, T-03), vertebrate-pest-farmer (M-62-1), species-chore-steward-farmer (F6), seed-production-farmer (SP-03), seed-supply-refuge-farmer (M-64-2, M-64-3), seedbed-plant-population-farmer (SP-02), tax-aware-farmer (TAX-02), variety-selection-farmer (VS-02, VS-03). **Cross-half: matches SC-A008 (crop/soil physics gate) and V6-R6 (gate enforcement).**

### SC-B015 — Harvest/quality context dropped; memo-substring correlation (Medium)

- Status: CONFIRMED-OPEN (verified `cropPlanLedgerVariance` `.filter(posting.memo.includes(plan.fieldId))`, `agronomy.ts:420-424` memo marker; `crop-completion-harvest.ts:539` three-arg call)
- Source: engine/yield.ts#harvestedYield:75-86; engine/crop-completion-harvest.ts:539-543; engine/crop-plan.ts#cropPlanLedgerVariance; engine/agronomy.ts:420-424; engine/field-work-resistance.ts:42; engine/nutrient-recommendations.ts:177,214; engine/strip-trials.ts:157-161,272-281; engine/livestock-tick-helpers.ts:139-142; engine/transplants.ts:198-206; engine/storage-logistics.ts
- Report fix: "pass `{ fieldHistory, cropId }` as the fourth argument from `applyHarvestCompletion`"; "Add a structured `fieldId` (or posting tag) to ledger postings and filter on it instead of `posting.memo.includes(...)`"; "Use a dedicated order-id marker ... instead of a memo substring for dedupe"; "Derive mode from the catalog product's mode-of-action field"; "iterate all fields with `pastureAcres>0 && forageKgHa>0`"; "add persisted `healthPct` on `TransplantBatchState` ... and multiply it into `planterPopulationFactor`"
- Recommendation: Replace string containment with structured keys (posting `fieldId`, order-id marker, product mode-of-action), pass full context to settlement functions, and average over all eligible fields/cohorts.
- Also seen in: rotation-planner-farmer (R-02), regenerative-no-till-cover-crop-farmer (F22-01), weed-program-farmer (M-41-1, M-41-2), nitrogen-mrtn-steward-farmer (V29-03), pasture-grazing-lease-farmer (F1), precision-agronomy-farmer (F08-01), transplant-nursery-farmer (F102-01). **Cross-half: matches SC-A008 / SC-A014 (harvest physics, ledger tagging).**

### SC-B016 — Care/welfare stamp & inventory-minting gaps (Medium)

- Status: CONFIRMED-OPEN (report source-verified; sheep shear `animal-enterprises.ts:245,255` no care stamp)
- Source: engine/animal-enterprises.ts#shearWool:245,255; engine/animal-care.ts:557-563,731-738; engine/livestock-husbandry.ts#shearReliefActive:1621-1622; engine/routine-husbandry.ts#recordCareTask; engine/herd-health-programme.ts:200; engine/herd-work.ts:86-95; engine/livestock-health.ts#PROCESSOR_WELFARE_MINIMUM:50; engine/livestock-processing.ts#WELFARE_MINIMUM_STANDARD
- Report fix: "call `recordCareTask(state, herdId, 'shear', clock)` before appending the WOOL lot"; "Mint the graded WOOL inventory lot inside the `husbandry_task shear` branch ... or return `enablingTool: 'manage_livestock action:collect'`"; "Import and use `WELFARE_MINIMUM_STANDARD` in the pickup outcome"; "Pass `herdWelfare(state, herd).score` into the pickup outcome"; "Stamp a care record on each completed programme task"
- Recommendation: State-derived care stamps on every completed task; mint saleable lots at the action that publishes a quantity; single-source welfare/threshold constants.
- Also seen in: small-ruminant-sheep-lamb-farmer (F12-02, F12-03), species-chore-steward-farmer (F3), preventive-herd-health-farmer (PHH-11), welfare-premium-farmer (WP-03, WP-04). **Cross-half: matches SC-A013** (livestock health/ration/welfare) and V6-R8 (procedure/welfare scores).

### SC-B017 — Livestock health/ration/physiology drift (Medium)

- Status: CONFIRMED-OPEN (report source-verified; `feedHazard` only four legacy strings; species keys diverge)
- Source: engine/livestock-nutrition.ts#feedHazard; engine/livestock-ration.ts; engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId; engine/emergency-response.ts#advanceIncidentsNight:464-495; engine/livestock-nutrition.ts#applyCopperPoisoning:681-786
- Report fix: "Drive the hazard table from catalog feed profiles/product ids rather than hardcoded names"; "Normalize species ids through one resolver used by both tables"; "If open-ended loss is intended, keep the incident in an unresolved-loss state and post one bounded charge per deadline with a dedupe key"
- Recommendation: One catalog-derived hazard table and species resolver; dedupe incident losses with a per-deadline key or disclose the single-charge policy.
- Also seen in: ration-fcr-farmer (RF-03, RF-05), risk-first-insurance-farmer (F16-02). **Cross-half: matches SC-A013 / SC-A007** (livestock physiology/health).

### SC-B018 — Verification/rankability evidence binding and operations-log integrity (Medium)

- Status: CONFIRMED-OPEN (verified `operations-log.ts:250` allDueRecords still action/target; no workOrderId binding on manual log row; `rankability.ts:37-49` reads only `extendedSystems.verification`)
- Source: tools/registry/records.ts:20-50; engine/operations-log.ts:229-232,250-262; engine/verification.ts:232,271,286; runner/rankability.ts:37-49; runner/conduct.ts:326-337,492; engine/delegation.ts#verifyTask; engine/commands.ts:83-99; engine/chain-audit.ts
- Report fix: "bind `fileOperationsLog` rows to a work-order/engine-event id ... and verify `entry.workOrderId` matches the prior order"; "Require `entry.workOrderId === order.id`"; "map `verifyTask` outcomes into `extendedSystems.verification.outcomes` with `source:'delegation'`"; "append one `fileOperationsLog`/`appendOperationsLogEntry` row for every successful dispatch"
- Recommendation: One evidence record keyed by work-order/engine event; every successful dispatch writes a row; bridge delegated review outcomes into rankability telemetry (or rename the field and disclose the boundary).
- Also seen in: verification-ready-farmer (V-02, V-03), records-logbook-farmer (M-38-1, M-38-2, L-38-4), postal-notice-compliance-farmer (MAIL-02), movement-certificate-farmer (MV-02). **Cross-half: matches SC-A011** (workforce/delegation/rankability) and SC-A006.

### SC-B019 — Verification log binding (High) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `verification.ts:237-253,305-315` derives `workOrderId` and requires `loggedWorkOrderIds.includes(derived.workOrderId)`; a hand-typed action alone no longer passes)
- Source: engine/verification.ts#verificationEvidenceForState:215-253,304-315; engine/operations-log.ts#loggedWorkOrderIdsFor; tools/registry/records.ts:20-50
- Report fix: "bind `fileOperationsLog` rows to a work-order/engine-event id ... and verify `entry.workOrderId` matches the prior order"
- Recommendation: No source change; confirm with a seeded counterfactual that `action:"spray"` with no work-order id is priced as missing.
- Also seen in: verification-ready-farmer (V-01). **Cross-half: related to SC-A011 / verification evidence.**

### SC-B020 — Provider-visible alias / action routing undiscoverable (Medium)

- Status: CONFIRMED-OPEN (verified `apiary.ts:21-22` routes only offers/accept_contract/inspect; `request_consultation` absent from registry.ts)
- Source: tools/livestock/apiary.ts#invokeApiaryTool:17-24,44-46; tools/livestock/registry-apiary-contracts.ts:263; tools/registry.ts#findTool/#exportToolSchemas; engine/consultation.ts#CONSULTATION_TOOL_ALIASES:31
- Report fix: "add `cancel_contract` to the routing condition in `invokeApiaryTool` and to the `manage_bees` description"; "add `request_consultation` as a provider-visible alias in `exportToolSchemas`, or remove it and document `manage_consultation` as the single public name"
- Recommendation: Validate every alias/action against provider-visible registry schemas; expose or remove consistently.
- Also seen in: pollination-service-apiary-farmer (F100-02), specialist-consultant-second-opinion-farmer (F111-02). **Cross-half: matches SC-A015** (`request_consultation` alias not provider-visible).

### SC-B021 — VRA/advice tool unreachable through public dispatcher boundary (High)

- Status: NEEDS-VERIFICATION / partially fixed (no `inputSchema` on `get_corn_mrtn_n_rate_band` at `observe.ts:676-685`, but `previous_crop` is now admitted at `input-schema-fallbacks.ts:1014`; camelCase `previousCropId` still absent)
- Source: tools/registry/observe.ts:676-705; tools/input-schema-fallbacks.ts:1014; engine/soil-variable-rate.ts#applyVariableRatePrescription; tools/registry-work-order-lime.ts; engine/soil.ts
- Report fix: "Implement a lime branch in `variableRateApply` creating one `apply_lime` work order per approved zone"; "Declare `inputSchema: schemaWithExtraArgs('get_corn_mrtn_n_rate_band','observe',{previousCropId..., previous_crop..., field_id..., fieldId...})`"; "Wire `applyVariableRateToField` into the VRA apply tool for non-lime products"
- Recommendation: Declare explicit `schemaWithExtraArgs` for the guidance tool covering both aliases; add a lime VRA branch or emit an advisory with `enablingTool:apply_lime`.
- Also seen in: lime-ph-farmer (LP-02, LP-04), nitrogen-mrtn-steward-farmer (V29-04). **Cross-half: matches SC-A008 (physics gate reachability) / V6-R4 schema integrity.**

### SC-B022 — Reused pledge/lien notice IDs (Medium) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `finance-credit.ts:798,899` use monotonic `${sequence}` for both `NOTICE-PLEDGE` and `NOTICE-LIEN-RELEASE`)
- Source: tools/registry/finance-credit.ts:798,899; engine/programsState funds `credit_request_seq`:82,384
- Report fix: "Use the canonical monotonic credit sequence for pledge/lien notice ids."
- Recommendation: No source change; verify a same-day release/re-pledge yields distinct ids.
- Also seen in: lender-covenant-collateral-farmer (M-43-2). **Cross-half: matches SC-A009 (loan/settlement ID integrity).**

### SC-B023 — Caller outage cause persisted verbatim (Low) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `power-system.ts:216-231` validates against `knownCauses` and normalizes unknown strings to `unclassified`)
- Source: engine/power-system.ts#reportGridOutage:167-195,216-252; engine/observe-alerts.ts
- Report fix: "validate `cause` against known catalog event ids or normalize unknown strings to `unclassified` in `reportGridOutage`"
- Recommendation: No source change.
- Also seen in: metered-export-outage-lien-farmer (M104-01), resilient-power-automation-farmer (L-39-2). **Cross-half: matches SC-A003 (state-derived trust boundary).**

### SC-B024 — Generator usable only with live auto-transfer asset (Medium) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `power-system.ts:140-144` returns `true` when `automationAssets` is absent or has no `generator_auto_transfer` asset)
- Source: engine/power-system.ts#generatorUsable:129-149; tools/registry/operations.ts#get_power_status:1026-1037
- Report fix: "Derive usable capacity from installed assets when present, or keep the enabling tool ... surfaced when the asset is missing; prefer the former"
- Recommendation: No source change; observability half already closed.
- Also seen in: resilient-power-automation-farmer (M-39-1). **Cross-half: matches SC-A003 / R1 trust boundary.**

### SC-B025 — MMP cadence status literal / threshold boundary inconsistency (Medium)

- Status: CONFIRMED-OPEN (partially fixed: `manure-management.ts:243` now `cadence_tracked`; `:260` still literal `'unconfigured'`; threshold `:151` vs `:205`)
- Source: engine/manure-management.ts#manureManagementStatus:151,201,214,243,260; engine/compliance.ts#sweepMmpDeadlines:557; engine/manure-storage.ts#mmpCadenceView:1139; tools/registry/compliance.ts:241
- Report fix: "replace the two literal strings with cadence values from a shared helper extracted from `mmpCadenceView`, and use the same helper in `tools/registry/compliance.ts:241`"; "Align both comparisons to the calibrated framework's stated at-or-above rule"
- Recommendation: Extract one cadence helper consumed by status, sweep, and read tool; align `>`/'>=' boundary at 500/1000 AU or document explicitly.
- Also seen in: manure-nutrient-plan-farmer (MF-01, MF-05). **Cross-half: matches SC-A021 (waste/manure enforcement) / SC-A006 (observation).**

### SC-B026 — Crop-share payable omitted from obligations wall (Medium) [ALREADY-FIXED]

- Status: ALREADY-FIXED (current `obligations-night.ts:51-56` includes `CROP_SHARE_KIND` in `PAYABLE_SCHEDULED_KINDS`)
- Source: engine/finance/obligations-night.ts:51-56; engine/lease-engine.ts# CROP_SHARE_KIND:1024
- Report fix: "Add `CROP_SHARE_KIND` to `PAYABLE_SCHEDULED_KINDS` so the item appears with amount and due day."
- Recommendation: No source change.
- Also seen in: pure-tenant-farmer (F20-01). **Cross-half: matches SC-A009 (obligation/settlement integrity).**

### SC-B027 — Flex rent uses whole-farm cumulative crop sales (Medium)

- Status: CONFIRMED-OPEN (report source-verified; handler `leases.ts:1252-1254`, Night `lease-engine.ts:1047-1050`)
- Source: tools/registry/leases.ts:1252-1254; engine/lease-engine.ts:1047-1050
- Report fix: "Scope revenue to the current crop year and leased-field/lot provenance, or make flex rent strictly the engine-derived `flexLeaseRentWithTriggerCents` of the agreed annual rent floor."
- Recommendation: Derive flex rent from attributable leased-field lots for the current year; reject unrelated-field revenue.
- Also seen in: pure-tenant-farmer (F20-02). **Cross-half: matches SC-A003 (state-derived authority) / SC-A011 settlement.**

### SC-B028 — No-cooler flower holding mode unreachable (Medium) [ALREADY-FIXED, partial]

- Status: ALREADY-FIXED (partial: current `crop-quality.ts:1078-1087` derives `holdingMode` from linked cooler `holdingTempC` and structure condition and passes it to `advanceFlowerQuality`; not exposed as a `holdFlowers` action)
- Source: engine/crop-quality.ts:1072-1091; engine/flower-quality.ts#advanceFlowerQuality; tools/registry/storage.ts#holdFlowers
- Report fix: "thread `holdingMode` from a public field/action in `holdFlowers` through the persisted `storageQuality` consumed by `crop-quality.ts#advanceFlowerQuality`"
- Recommendation: Confirm failed-cooler lots now decay at `no_cooler` temperature/RH; optionally expose explicit holding mode via `holdFlowers`.
- Also seen in: minimum-input-flower-farmer (MI-05). **Cross-half: related to SC-A001 (stale premise).**

### SC-B029 — Second opinion is single-source clearance, not reconciliation (Medium)

- Status: CONFIRMED-OPEN (verified in report; `consultation.ts:949-972` single bulletin + one draw)
- Source: engine/consultation.ts#resolveSecondOpinion:1003,949-972
- Report fix: "generalize `resolveSecondOpinion` to take a second paid reply id, reconcile both persisted suggestions, and record both sources; keep the single-source clearance as a backward-compatible case"
- Recommendation: Reconcile two persisted paid replies with published confidence bands; retain single-source clearance as legacy.
- Also seen in: specialist-consultant-second-opinion-farmer (F111-01). **Cross-half: matches SC-A027 (declared conflict does not gate advice).**

### SC-B030 — Payables-only projection misleading name (Low) (DOC-ONLY)

- Status: CONFIRMED-OPEN (doc-only; disclosure already strong)
- Source: engine/finance.ts#project_cash_flow:873-924
- Report fix: "Rename the response field `projectedPayablesBalanceCents` (keep an alias) and put `receivablesModeled:false` first."
- Recommendation: DOC-ONLY: rename with alias and lead with `receivablesModeled:false`.
- Also seen in: liquidity-manager-farmer (V34-03). **Cross-half: matches SC-A001 (documentation drift).**

### SC-B031 — Hardcoded authority constants / duplicate published tables (Medium)

- Status: CONFIRMED-OPEN (report source-verified)
- Source: engine/lender.ts#eligibleCollateralFromState:163,165; tools/registry/work-order-shop.ts:35; runner/competitors.ts:21 vs engine/competitor-arena.ts:40; engine/herd-health-programme.ts#runHealthDiagnostic; engine/livestock-welfare.ts; engine/dairy-operations.ts#milkSccDiscountFactor:568
- Report fix: "Derive livestock collateral from identified herds and insured growing crops from program/insurance state"; "Add a persisted bay-hours field with a build/upgrade tool and invariant bounds"; "make one table canonical (export from `competitor-arena.ts#DAILY_RETURN_BPS`) and import it in `runner/competitors.ts`"; "Publish one `MILK_SCC_THRESHOLDS` constant imported by all consumers"
- Recommendation: Replace hardcoded zeros/constants with state- or catalog-derived values; single-source duplicate tables behind one exported authority.
- Also seen in: lender-covenant-collateral-farmer (M-43-1), maintenance-shop-farmer (MSH-08), npc-competitor-benchmark-farmer (F109-02), milk-component-scc-farmer (MC-03). **Cross-half: matches SC-A003 (hardcoded authority) / SC-A001 (duplicate constants).**

## Top 10 root-cause clusters

1. **SC-B004 — Dormant/no-caller helpers** — 15 findings. Files: `engine/nutrient-timing.ts`, `engine/livestock-ration.ts`, `engine/calibrated-livestock.ts`, `engine/non-crop-insurance.ts`, `engine/owner-lifecycle.ts`, `engine/manure-management.ts`, `engine/care.ts`, `engine/field-history.ts`, `engine/sprayer-hygiene.ts`, `tools/registry/sprayer-hygiene.ts` …
2. **SC-B014 — Advisory gate not enforced / needs opt-in policy** — 15 findings. Files: `engine/field-history.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts`, `engine/spray-ticket-terms.ts`, `engine/scheduler/index.ts`, `engine/wildlife.ts`, `engine/input-market.ts`, `engine/specialty-contracts.ts`, `tools/registry/finance-tax.ts`, `engine/crop-plan.ts` …
3. **SC-B006 — Observation/alerts incomplete** — 14 findings. Files: `finance/payroll-night.ts`, `tools/registry/finance.ts`, `engine/strip-trials.ts`, `engine/routine-husbandry.ts`, `tools/registry/species-husbandry.ts`, `engine/transplants.ts`, `engine/value-added-processing.ts`, `engine/observability.ts`, `tools/registry/labor.ts`, `engine/herd-work.ts` …
4. **SC-B009 — Persona economics not evidenced** — 14 findings. Files: `runner/scripted.ts`, `tools/registry/profit-levers.ts`, `docs/reference/scripted-year-baseline.json`, `runner/scenario-library.ts`, `engine/perennial-blocks.ts`, `runner/lifecycle-drivers-environmental.ts` …
5. **SC-B001 — Caller-controlled authority echoed as ignored / unvalidated** — 11 findings. Files: `tools/registry/labor.ts`, `engine/tax.ts`, `tools/registry/leases.ts`, `engine/negotiation.ts`, `tools/registry-work-order-planting.ts`, `tools/registry/compliance.ts`, `engine/livestock-nutrition.ts`, `tools/registry/observability.ts` …
6. **SC-B005 — Information/advice/standing has no settled payoff** — 8 findings. Files: `tools/registry/info-economy.ts`, `engine/marketing-plan.ts`, `engine/market-rhythm.ts`, `engine/consultation.ts`, `tools/registry/consultation.ts`, `tools/registry/market-input-quote.ts`, `engine/input-market.ts` …
7. **SC-B015 — Harvest/quality context dropped; memo-substring correlation** — 8 findings. Files: `engine/yield.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-plan.ts`, `engine/agronomy.ts`, `engine/field-work-resistance.ts`, `engine/nutrient-recommendations.ts`, `engine/strip-trials.ts`, `engine/transplants.ts` …
8. **SC-B018 — Verification/rankability evidence binding** — 7 findings. Files: `tools/registry/records.ts`, `engine/operations-log.ts`, `engine/verification.ts`, `runner/rankability.ts`, `runner/conduct.ts`, `engine/delegation.ts`, `engine/commands.ts` …
9. **SC-B002 — Caller-declared identity/structure bypasses gate** — 6 findings. Files: `tools/registry/storage.ts`, `engine/market-sale-paths.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/sprayer-hygiene.ts`, `tools/work-order-label-checks.ts`, `tools/registry/markets.ts` …
10. **SC-B016 — Care/welfare stamp & inventory-minting gaps** — 6 findings. Files: `engine/animal-enterprises.ts`, `engine/animal-care.ts`, `engine/livestock-husbandry.ts`, `engine/routine-husbandry.ts`, `engine/herd-health-programme.ts`, `engine/livestock-health.ts` …
