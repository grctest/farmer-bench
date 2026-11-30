# Scenario A — OPEN findings inventory (first alphabetical half)

Coverage: **60 result folders** — alphabetical positions 1–60 of 121 (`acreage-report-spot-check-farmer` → `land-expansion-leasing-farmer`), including the nested audits under `contractors/` (26), `finance/` (12), `energy/` (4). The 61 second-half folders are out of scope. Cross-cutting `README.md` and `V6-REMEDIATION-PLAN.md` were read.

Folders covered: `acreage-report-spot-check-farmer`, `adaptive-strategy-switching-farmer`, `advanced-reproduction-farmer`, `apiary-orchard-pollination-grade-farmer`, `aquaculture-fish-pond-farmer`, `beneficial-insects-farmer`, `bin-silo-steward-farmer`, `biosecurity-disease-farmer`, `body-condition-reserve-farmer`, `breeding-genetics-farmer`, `certified-organic-ecosystem-farmer`, `chicken-farmer`, `colostrum-neonatal-farmer`, `combine-settings-farmer`, `compaction-trafficability-farmer`, `conception-to-weaning-farmer`, `conservation-lease-farmer`, `contract-derivatives-marketer-farmer`, `contractors`, `coop-hedging-farmer`, `cow-farmer`, `crew-development-farmer`, `crops-only-farmer`, `custom-hire-operator-farmer`, `dairy-cull-replacement-farmer`, `dead-stock-disposal-farmer`, `diversified-ancillary-income-farmer`, `drydown-moisture-farmer`, `ecosystem-credit-stacking-farmer`, `elevator-matrix-farmer`, `energy`, `farm-security-farmer`, `feed-hazard-auditor-farmer`, `feedlot-finishing-farmer`, `finance`, `flex-crop-share-farmer`, `flower-farmer`, `flower-seasonal-labor-farmer`, `flower-value-added-farmer`, `flower-zone-specialist-farmer`, `food-safety-traceability-farmer`, `forage-hay-enterprise-farmer`, `fsa-insolvency-recovery-farmer`, `fuel-logistics-farmer`, `greenhouse-specialty-crop-farmer`, `hands-off-delegator-farmer`, `harvest-logistics-farmer`, `herd-work-day-farmer`, `high-input-flower-farmer`, `honey-farmer`, `identity-preserved-contract-grain-farmer`, `incident-command-responder-farmer`, `input-bulk-buyer-farmer`, `integrated-two-enterprise-farmer`, `intercrop-grazing-farmer`, `ipm-scout-farmer`, `irrigation-water-rights-farmer`, `label-compliant-applicator-farmer`, `labor-compliance-farmer`, `land-expansion-leasing-farmer`.

Counts: **245 OPEN findings** → **31 unique root causes**. Severity: 2 Critical, 41 High, 122 Medium, 77 Low, 3 Economic. Excluded: Resolved / Now-fixed / Verified-working / Re-verified-functional / Not-a-finding / Evidence-chain sections. Statuses are quick symbolic source checks against `src/`, not runtime probes.

## Recurring root-cause clusters

- **Stale symbol paths / prompt-vs-source documentation drift** — 26 findings across 21 folders.
- **Heterogeneous single-instance gaps (no cross-folder duplicate)** — 23 findings across 15 folders.
- **Caller-controlled authority not state-derived (ignoredArgs/trust boundary)** — 18 findings across 14 folders.
- **Persona/entity economics not evidenced (no fixed-seed driver)** — 17 findings across 17 folders.
- **Market/advice pricing, freshness and fee gaps** — 16 findings across 7 folders.
- **Observation/alerts incomplete (missing enablingTool or dedicated readout)** — 15 findings across 15 folders.
- **Livestock reproduction/genetics protocol and conception gaps** — 15 findings across 8 folders.
- **Crop/soil physics gate gap (trafficability, drainage, bearing, bloom, GDD, irrigation)** — 14 findings across 9 folders.
- **Loan/capital-call/settlement integrity (duplication, deferral, IDs, fines)** — 13 findings across 8 folders.
- **Contractor quote/observation drift (9-week, rounding, penalty, seed, below-quote)** — 10 findings across 2 folders.
- **Workforce/crew/delegation authority gaps** — 8 findings across 4 folders.
- **Sale/withdrawal gate uses fallback instead of lineage/lot provenance** — 6 findings across 5 folders.
- **Livestock health/ration/welfare/handling gaps** — 6 findings across 4 folders.
- **Harvest/cart/straw/combine mechanic gaps** — 5 findings across 4 folders.
- **Consultation `request_consultation` alias not provider-visible** — 5 findings across 5 folders.
- **Consultation ready-reply notice lacks advisory alert/enablingTool** — 5 findings across 5 folders.
- **Flowering heat rule has no flower branch** — 5 findings across 5 folders.
- **FSA/crop-program authority, invariant, deadline, preview** — 4 findings across 2 folders.
- **Cancelled consultation forfeits fee with no balanced receipt** — 4 findings across 4 folders.
- **Collateral/warehouse-receipt/lien integrity** — 4 findings across 3 folders.
- **Waste/manure/decommission enforcement gaps** — 4 findings across 2 folders.
- **Named provider identity missing / service descriptor not bookable** — 3 findings across 3 folders.
- **Contractor next-available-week hint reuses wrong capacity context** — 3 findings across 3 folders.
- **Energy enterprise settlement/NAV/multiplier gaps** — 3 findings across 3 folders.
- **Ecosystem credit stacking / verification evidence** — 3 findings across 1 folders.
- **Biosecurity movement-certificate / notice-ID gaps** — 2 findings across 1 folders.
- **Declared conflict does not gate advice/application** — 2 findings across 2 folders.
- **Immediate contractor hire bypasses gates / creates real inventory** — 2 findings across 2 folders.
- **Reputation terms multiplier not wired into pricing** — 2 findings across 2 folders.

## Findings

### SC-A001 — Stale symbol paths / prompt-vs-source documentation drift (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/advanced-reproduction.ts:415, src/farmbench/engine/observe-views.ts:1872-1873, src/farmbench/tools/registry/foundation.ts:571-572, src/farmbench/engine/observe-views.ts:1872-1873,, src/farmbench/tools/registry/observe.ts:856, src/farmbench/tools/registry/market-channels.ts:311, src/farmbench/tools/registry/advanced-systems.ts:170, src/farmbench/tools/registry/observe.ts:856,, src/farmbench/engine/reputation.ts#reputationBand:96
- Report fix: publish the authoritative `dueDay` derived from `daysBred` alongside `forecastOnly` in `src/farmbench/engine/observe-views.ts`, and keep the parturition row advisory.
- Recommendation: DOC-ONLY: correct prompt/`lat.md`/tool descriptions to the live symbol paths and canonical names; no state-mutating source change.
- Also seen in: conception-to-weaning-farmer (C-02), contract-derivatives-marketer-farmer (V35-03), contractors/accountant (ACC-05), contractors/beekeeper-pollination-contract (L-1), contractors/certification-auditor (L-3), contractors/custom-drilling (C-02), contractors/custom-planting (C-02), contractors/custom-tillage (C-02), contractors/food-safety-residue-lab (L-1), contractors/food-safety-residue-lab (L-3), contractors/union-representative (L-1), custom-hire-operator-farmer (F26-02), elevator-matrix-farmer (V30-02), energy/solar-array (SO-02), energy/solar-array (SO-03), energy/wind-turbine (WI-03), finance/collateral-lien (LIEN-03), finance/crop-insurance-policy (CI-01), finance/crop-insurance-policy (CI-04), finance/emergency-microloan (EM-02), finance/forward-marketing-contract (FWD-04), finance/futures-position (FUT-03), greenhouse-specialty-crop-farmer (GRH-02), greenhouse-specialty-crop-farmer (GRH-03), greenhouse-specialty-crop-farmer (GRH-05), identity-preserved-contract-grain-farmer (F25-01)
- Source files needing change: `src/farmbench/catalog/certifications.ts`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/markets.ts`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/diversified-enterprises.ts` …

### SC-A002 — Heterogeneous single-instance gaps (no cross-folder duplicate) (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/consultation.ts:188, src/farmbench/engine/consultation.ts#ConsultDeliverableKind, advanceConsultationNight, taxElectionState, src/farmbench/tools/registry/storage.ts:443-455,, src/farmbench/engine/storage-logistics.ts:276-311, binPrepSpoilageMultiplier, lastBinPrepYearIndex, src/farmbench/engine/storage-logistics.ts:743
- Report fix: Extend `consultation.ts#ConsultDeliverableKind` and `advanceConsultationNight` accountant branch to emit a year-stamped election/filing document key consumed by a tax gate, or narrow `lat.md/finance.md` and the tool description to projection-only.
- Recommendation: Extend `consultation.ts#ConsultDeliverableKind` and `advanceConsultationNight` accountant branch to emit a year-stamped election/filing document key consumed by a tax gate, or narrow `lat.md/finance.md` and the tool description to projection-only.
- Also seen in: bin-silo-steward-farmer (M-42-3), bin-silo-steward-farmer (L-42-4), contractors/accountant (ACC-01), contractors/beekeeper-pollination-contract (H-1), contractors/farm-lender (M-2), contractors/field-verification-inspector (M-1), contractors/field-verification-inspector (L-2), contractors/insurance-adjuster (M-1), contractors/insurance-adjuster (M-2), crops-only-farmer (CRO-02), finance/flower-enterprise-budget (FBE-02), finance/flower-enterprise-budget (FBE-04), finance/flower-enterprise-budget (FBE-06), finance/government-direct-credit (GOV-03), finance/government-direct-credit (GOV-04), finance/government-direct-credit (GOV-05), flower-farmer (FF-05), flower-value-added-farmer (VA-06), input-bulk-buyer-farmer (IB-06), integrated-two-enterprise-farmer (F19-02), intercrop-grazing-farmer (L-60-4), label-compliant-applicator-farmer (L-04), label-compliant-applicator-farmer (L-05)
- Source files needing change: `src/farmbench/catalog/economics.ts`, `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/flower-enterprise.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/insurance.ts`, `src/farmbench/engine/labor.ts` …

### SC-A003 — Caller-controlled authority not state-derived (ignoredArgs/trust boundary) (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/livestock/registry-livestock-sales.ts:1563-1576, src/farmbench/engine/dairy-operations.ts#purchaseLactationDay:214, buyLivestock, lactationDay, src/farmbench/engine/greenhouse-climate.ts:454-470, src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials, src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD, releaseGreenhouseBeneficials, trafficOverride
- Report fix: Price lactation state from a catalog-derived curve, or refuse caller lactation day and derive from purchase age/breeding
- Recommendation: Price lactation state from a catalog-derived curve, or refuse caller lactation day and derive from purchase age/breeding
- Also seen in: beneficial-insects-farmer (L-61-2), compaction-trafficability-farmer (CT-02), contractors/extension-bulletin (EB-04), contractors/neighbour-coffee (NC-04), coop-hedging-farmer (F21-03), dairy-cull-replacement-farmer (DC-01), feedlot-finishing-farmer (F103-03), finance/collateral-lien (LIEN-02), finance/forward-marketing-contract (FWD-02), finance/option-position (OP-01), finance/warehouse-receipt (WR-02), herd-work-day-farmer (HW-02), input-bulk-buyer-farmer (IB-01), input-bulk-buyer-farmer (IB-03), input-bulk-buyer-farmer (IB-04), input-bulk-buyer-farmer (IB-05), label-compliant-applicator-farmer (L-02), label-compliant-applicator-farmer (L-03)
- Source files needing change: `src/farmbench/catalog/data/products/manifest.json`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/options.ts`, `src/farmbench/catalog/supply-shocks.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/crop-interventions.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/greenhouse-climate.ts`, `src/farmbench/engine/info-network.ts`, `src/farmbench/engine/input-market.ts`, `src/farmbench/engine/lender.ts` …

### SC-A004 — Persona/entity economics not evidenced (no fixed-seed driver) (High)

- Status: NEEDS-VERIFICATION (evidence gap, not a code defect; needs a seeded persona run)
- Source: src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries, src/farmbench/docs/reference/scripted-year-baseline.json, README, profitLeversToolEntries, src/farmbench/engine/market-advice.ts:68,451-454, ADVICE_SALE_PRICE_CAP_BPS, src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries., src/farmbench/docs/reference/scripted-year-baseline.json#lensCounterfactuals, lensCounterfactuals
- Report fix: Add seed-1 layer-only and broiler-only driver assertions with a positive NAV delta, or publish a catalog-derived margin band in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` marked as an estimate.
- Recommendation: DOC-ONLY / evidence gate: publish seeded persona drivers and reviewed margin bands, or disclose the band as unverifiable; do not invent constants.
- Also seen in: bin-silo-steward-farmer (E-42-1), chicken-farmer (CHK-01), contractors/extension-bulletin (EB-03), contractors/market-analyst (MA-04), contractors/neighbour-coffee (NC-03), cow-farmer (COW-01), crops-only-farmer (CRO-01), dead-stock-disposal-farmer (DS-05), finance/crop-insurance-policy (CI-03), finance/flower-enterprise-budget (FBE-01), finance/operating-line (OL-05), finance/option-position (OP-05), finance/term-loan (TL-05), food-safety-traceability-farmer (E-37-1), greenhouse-specialty-crop-farmer (GRH-01), honey-farmer (HNY-01), ipm-scout-farmer (E-40-1)
- Source files needing change: `src/farmbench/catalog/data/crops/cut_flowers.json`, `src/farmbench/catalog/data/crops/sunflower_flowers.json`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/flower-contract.ts`, `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/market-advice.ts`, `src/farmbench/runner/lifecycle-drivers.ts`, `src/farmbench/runner/scenario-library.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/profit-levers.ts`

### SC-A005 — Market/advice pricing, freshness and fee gaps (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/market-advice.ts:213-284, src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-155,568-575, src/farmbench/engine/market-advice.ts:438-455, src/farmbench/engine/market-advice.ts, src/farmbench/tools/registry/advanced-systems.ts:688-757, src/farmbench/catalog/options.ts:202, openOptionPosition, hedgeExposure, src/farmbench/engine/quote.ts#equipmentDealerQuote:55-117
- Report fix: Add topic-specific settlement bridges in `src/farmbench/engine/market-advice.ts` (e.g. `adviceBasisLockDecision`, `adviceHtaDecision`) consumed by contract tools, or publish `advisoryOnly:true` in `get_advice` data for every non-price topic.
- Recommendation: Add topic-specific settlement bridges in `src/farmbench/engine/market-advice.ts` (e.g. `adviceBasisLockDecision`, `adviceHtaDecision`) consumed by contract tools, or publish `advisoryOnly:true` in `get_advice` data for every non-price topic.
- Also seen in: contract-derivatives-marketer-farmer (V35-02), contractors/equipment-dealer (M-1), contractors/equipment-dealer (M-2), contractors/equipment-dealer (M-3), contractors/extension-bulletin (EB-01), contractors/extension-bulletin (EB-02), contractors/market-analyst (MA-01), contractors/market-analyst (MA-02), contractors/market-analyst (MA-03), contractors/market-analyst (MA-05), contractors/neighbour-coffee (NC-01), contractors/neighbour-coffee (NC-02), contractors/paid-weather-service (PW-02), contractors/paid-weather-service (PW-03), contractors/paid-weather-service (PW-04), finance/option-position (OP-04)
- Source files needing change: `src/farmbench/catalog/options.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/equipment-advice.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/info-network.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/market-advice.ts`, `src/farmbench/engine/quote.ts`, `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/tools/registry/machinery-auction.ts` …

### SC-A006 — Observation/alerts incomplete (missing enablingTool or dedicated readout) (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/observe.ts#buildObservation, src/farmbench/engine/flower-enterprise.ts:138-173, buildObservation, floweringHotDays, src/farmbench/engine/fsa.ts#fsaPaymentReadout, src/farmbench/engine/fsa.ts#fsaPaymentReadout., src/farmbench/engine/programs.ts, src/farmbench/engine/calibrated-finance.ts, advancedReproductionAlerts
- Report fix: add a `flowerEnterprise` observation view sourced from FBE-02 plus florist capacity and cull share, with `enablingTool` hints (`hold_flowers`, `sell_direct`).
- Recommendation: add a `flowerEnterprise` observation view sourced from FBE-02 plus florist capacity and cull share, with `enablingTool` hints (`hold_flowers`, `sell_direct`).
- Also seen in: acreage-report-spot-check-farmer (A-04), breeding-genetics-farmer (BG-16), chicken-farmer (CHK-05), crew-development-farmer (CW-04), dead-stock-disposal-farmer (DS-04), drydown-moisture-farmer (V31-02), finance/coop-capital-call (COOP-04), finance/emergency-microloan (EM-03), finance/flower-enterprise-budget (FBE-03), finance/forward-marketing-contract (FWD-01), finance/futures-position (FUT-01), finance/warehouse-receipt (WR-04), honey-farmer (HNY-03), input-bulk-buyer-farmer (IB-02), land-expansion-leasing-farmer (F11-01)
- Source files needing change: `src/farmbench/catalog/community.ts`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/land-auctions.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/flower-enterprise.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/harvest.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/market-system.ts` …

### SC-A007 — Livestock reproduction/genetics protocol and conception gaps (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/registry/advanced-reproduction.ts:30,57-74, src/farmbench/engine/advanced-reproduction.ts:30,57-74, src/farmbench/tools/input-schema-fallbacks.ts:493-495, src/farmbench/tools/registry.ts#fallbackInputSchema:256, src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol:182-183, aiDay, daysToAi, aiYearIndex, src/farmbench/engine/livestock-genetics.ts:775,793,808
- Report fix: Add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME:232` with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id`
- Recommendation: Add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME:232` with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id`
- Also seen in: advanced-reproduction-farmer (AR-01), advanced-reproduction-farmer (AR-02), advanced-reproduction-farmer (AR-03), advanced-reproduction-farmer (AR-04), body-condition-reserve-farmer (BC-02), colostrum-neonatal-farmer (CN-D), colostrum-neonatal-farmer (CN-G), conception-to-weaning-farmer (C-01), conception-to-weaning-farmer (C-03), conception-to-weaning-farmer (C-04), contractors/custom-tillage (C-04), dairy-cull-replacement-farmer (DC-02), dairy-cull-replacement-farmer (DC-03), dead-stock-disposal-farmer (DS-03), feedlot-finishing-farmer (F103-01)
- Source files needing change: `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/enabling-tool-integrity.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/livestock-genetics.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/livestock-tick-helpers.ts` …

### SC-A008 — Crop/soil physics gate gap (trafficability, drainage, bearing, bloom, GDD, irrigation) (High)

- Status: ALREADY-FIXED (H-40-1 literal "no caller" claim: caller now at `field-work-advisory.ts:231`/`observe-alerts.ts:1484`; treatment default still `pestAdvisoryPressure` → NEEDS-VERIFICATION)
- Source: src/farmbench/engine/pests.ts:543, src/farmbench/tools/registry/field-work-advisory.ts:137-175, pestDegreeDayPressure, pestEpidemiologyAdvice, src/farmbench/engine/perennial-blocks.ts:477, src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL, harvestBlock, NOT_BEARING, src/farmbench/engine/apiary-gates.ts:144
- Report fix: Call `pestDegreeDayPressure` in `pestEpidemiologyAdvice` with profile, computed degree days, rotation pressure and leaf wetness; pass its result as the default pressure.
- Recommendation: Call `pestDegreeDayPressure` in `pestEpidemiologyAdvice` with profile, computed degree days, rotation pressure and leaf wetness; pass its result as the default pressure.
- Also seen in: apiary-orchard-pollination-grade-farmer (F106-01), apiary-orchard-pollination-grade-farmer (F106-02), certified-organic-ecosystem-farmer (F09-01), compaction-trafficability-farmer (CT-01), compaction-trafficability-farmer (CT-04), contractors/beekeeper-pollination-contract (H-2), crops-only-farmer (CRO-03), drydown-moisture-farmer (V31-01), drydown-moisture-farmer (V31-03), drydown-moisture-farmer (V31-04), flower-zone-specialist-farmer (ZO-04), ipm-scout-farmer (H-40-1), ipm-scout-farmer (M-40-2), irrigation-water-rights-farmer (F27-01)
- Source files needing change: `src/farmbench/engine/apiary-gates.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/harvest-moisture.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/run-config.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/runner/dispatcher.ts` …

### SC-A009 — Loan/capital-call/settlement integrity (duplication, deferral, IDs, fines) (Critical)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/registry/finance-credit.ts:147-479, src/farmbench/engine/finance.ts:668-753, src/farmbench/tools/registry/finance-credit.ts#request_credit, src/farmbench/catalog/finance.ts:668-753, src/farmbench/tools/registry/diversification.ts:641-653, src/farmbench/engine/bees.ts, fulfilledColonies, productUnits, src/farmbench/tools/registry/diversification.ts:734-737
- Report fix: : in `tools/registry/finance-credit.ts#request_credit`, before scheduling, reject when a pending `CREDIT_DISBURSEMENT_KIND` item with the same `productId` exists (`DUPLICATE_CREDIT_REQUEST`, echo pending id and `enablingTool:'get_credit_status'`); alternatively key one loan per product per crop year in `programsState.applic
- Recommendation: : in `tools/registry/finance-credit.ts#request_credit`, before scheduling, reject when a pending `CREDIT_DISBURSEMENT_KIND` item with the same `productId` exists (`DUPLICATE_CREDIT_REQUEST`, echo pending id and `enablingTool:'get_credit_status'`); alternatively key one loan per product per crop year in `programsState.a …
- Also seen in: adaptive-strategy-switching-farmer (F15-02), diversified-ancillary-income-farmer (F18-01), finance/coop-capital-call (COOP-01), finance/coop-capital-call (COOP-02), finance/coop-capital-call (COOP-03), finance/coop-capital-call (COOP-05), finance/crop-insurance-policy (CI-02), finance/emergency-microloan (EM-01), finance/emergency-microloan (EM-04), finance/government-direct-credit (GOV-01), finance/government-direct-credit (GOV-02), finance/option-position (OP-03), finance/term-loan (TL-06)
- Source files needing change: `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/options.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/coop.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/registry/diversification.ts` …

### SC-A010 — Contractor quote/observation drift (9-week, rounding, penalty, seed, below-quote) (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/registry/machinery/hire-contractor.ts:528-543, offeredRate, quotedRatePerAcre, bookOnly, src/farmbench/engine/machinery.ts#contractorMarketView, src/farmbench/engine/machinery.ts:630,1899-1900, src/farmbench/tools/registry/machinery/hire-contractor.ts:454, src/farmbench/engine/observe-views.ts:3052,3083,3114, src/farmbench/engine/commercial-helpers.ts#contractorRate:16-29
- Report fix: Apply the same integer/>=quote validation to offeredImmediateRate before the immediate booking is priced, while still ignoring above-quote offers.
- Recommendation: Apply the same integer/>=quote validation to offeredImmediateRate before the immediate booking is priced, while still ignoring above-quote offers.
- Also seen in: contractors/custom-baling (BA-Q9), contractors/custom-baling (BA-BELOW), contractors/custom-baling (BA-ROUND), contractors/custom-baling (BA-PENALTY), contractors/custom-baling (BA-OBSSEED), contractors/custom-trucking (TR-Q9), contractors/custom-trucking (TR-BELOW), contractors/custom-trucking (TR-ROUND), contractors/custom-trucking (TR-PENALTY), contractors/custom-trucking (TR-OBSSEED)
- Source files needing change: `src/farmbench/engine/commercial-helpers.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`

### SC-A011 — Workforce/crew/delegation authority gaps (High)

- Status: ALREADY-FIXED (CW-01 cap half: `MAX_SPEND_AUTHORITY_CENTS`/`AUTHORITY_EXCEEDED` live at `workforce.ts:58,839`; manager-authority half still open)
- Source: src/farmbench/runner/rankability.ts:37-49, src/farmbench/runner/conduct.ts:326-337,492, src/farmbench/engine/verification.ts, src/farmbench/engine/delegation.ts, src/farmbench/tools/registry/labor-payroll.ts:51, src/farmbench/engine/consultation.ts#unionRepLabourAdvice., src/farmbench/tools/registry/labor.ts, src/farmbench/engine/labor.ts, src/farmbench/tools/registry/letters.ts#letterDispatcher:49-59
- Report fix: map `verifyTask`/`advanceDelegationNight` failed-critical outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"` in `src/farmbench/engine/delegation.ts`, or rename the rankability field so the boundary is explicit and stop advertising delegated review as a ranking guardrail.
- Recommendation: map `verifyTask`/`advanceDelegationNight` failed-critical outcomes into `extendedSystems.verification.outcomes` with `source:"delegation"` in `src/farmbench/engine/delegation.ts`, or rename the rankability field so the boundary is explicit and stop advertising delegated review as a ranking guardrail.
- Also seen in: contractors/union-representative (M-1), contractors/union-representative (M-2), crew-development-farmer (CW-01), crew-development-farmer (CW-02), hands-off-delegator-farmer (D-01), hands-off-delegator-farmer (D-02), hands-off-delegator-farmer (D-03), herd-work-day-farmer (HW-01)
- Source files needing change: `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labor.ts`, `src/farmbench/engine/labour-management.ts`, `src/farmbench/engine/letters.ts`, `src/farmbench/engine/verification.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/runner/conduct.ts`, `src/farmbench/runner/rankability.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/delegation.ts` …

### SC-A012 — Sale/withdrawal gate uses fallback instead of lineage/lot provenance (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/food-safety.ts:86-94, src/farmbench/engine/livestock-sale-gate.ts:143-147,, src/farmbench/tools/livestock/registry-livestock-sales.ts:620-624, matchingWithdrawalActive, src/farmbench/tools/registry/crop-animal-expansion.ts:607-611, src/farmbench/engine/animal-enterprises.ts:984-1046, lotId, lienSaleGuard, src/farmbench/catalog/markets.ts:139,580,773
- Report fix: Thread each lot's persisted `sourceHerdIds` into a per-lot withdrawal predicate; when raw lineage is absent return a specific `TRACEABILITY_INCOMPLETE` block instead of same-species matching.
- Recommendation: Thread each lot's persisted `sourceHerdIds` into a per-lot withdrawal predicate; when raw lineage is absent return a specific `TRACEABILITY_INCOMPLETE` block instead of same-species matching.
- Also seen in: aquaculture-fish-pond-farmer (F14-04), contractors/lawyer (LAW-06), food-safety-traceability-farmer (H-37-1), food-safety-traceability-farmer (M-37-2), forage-hay-enterprise-farmer (F23-01), greenhouse-specialty-crop-farmer (GRH-04)
- Source files needing change: `src/farmbench/catalog/markets.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`

### SC-A013 — Livestock health/ration/welfare/handling gaps (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead, src/farmbench/tools/livestock/registry-livestock-depth.ts:122-159, src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth, src/farmbench/engine/scoring.ts#environmentalQualityBreakdown, src/farmbench/runner/scenario-library.ts#runLensCounterfactual, src/farmbench/docs/reference/scripted-year-baseline.json, V6_PERSONA_LENS_IDS, runLensCounterfactual, src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock
- Report fix: Multiply settled cull value by a bounded condition factor from `conditionScoreFromHealth` and feed the same factor to sale/welfare gates without double counting the NAV condition bucket.
- Recommendation: Multiply settled cull value by a bounded condition factor from `conditionScoreFromHealth` and feed the same factor to sale/welfare gates without double counting the NAV condition bucket.
- Also seen in: body-condition-reserve-farmer (BC-03), body-condition-reserve-farmer (BC-04), chicken-farmer (CHK-03), chicken-farmer (CHK-04), feedlot-finishing-farmer (F103-02), herd-work-day-farmer (HW-03)
- Source files needing change: `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/runner/scenario-library.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/registry/poultry.ts`

### SC-A014 — Harvest/cart/straw/combine mechanic gaps (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/registry.ts:579-633, src/farmbench/tools/input-schema-fallbacks.ts:704, src/farmbench/tools/registry/field-work.ts, TOOL_REGISTRY, src/farmbench/engine/animal-enterprises.ts:815, growthDays, FISH_GROWTH_DAYS, NOT_READY, src/farmbench/tools/registry/info-advice.ts:102-151
- Report fix: Add `inputSchema: schemaWithExtraArgs('harvest_field', 'field_work', { cylinderConcaveMm: { type:'number', minimum:0, maximum:30 }, fanRpm: { type:'number', minimum:400, maximum:1500 }, groundSpeedKph: { type:'number', minimum:2, maximum:12 }, rotorSpeedRpm: { type:'number' }, sieveOpeningMm: { type:'number' }, ... })` in `field-
- Recommendation: Add `inputSchema: schemaWithExtraArgs('harvest_field', 'field_work', { cylinderConcaveMm: { type:'number', minimum:0, maximum:30 }, fanRpm: { type:'number', minimum:400, maximum:1500 }, groundSpeedKph: { type:'number', minimum:2, maximum:12 }, rotorSpeedRpm: { type:'number' }, sieveOpeningMm: { type:'number' }, ... })` …
- Also seen in: aquaculture-fish-pond-farmer (F14-07), combine-settings-farmer (V32-01), contractors/paid-weather-service (PW-01), harvest-logistics-farmer (V33-01), harvest-logistics-farmer (V33-03)
- Source files needing change: `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/harvest-logistics.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/info-advice.ts`

### SC-A015 — Consultation `request_consultation` alias not provider-visible (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31, src/farmbench/engine/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31, src/farmbench/tools/registry.ts:675-677, findTool, src/farmbench/tools/registry.ts:741-743
- Report fix: Register the documented name in `consultationToolEntries` or update docs/prompt to the canonical `manage_consultation action=request`.
- Recommendation: Register the documented name in `consultationToolEntries` or update docs/prompt to the canonical `manage_consultation action=request`.
- Also seen in: contractors/accountant (S-01), contractors/crop-consultant-agronomist (S-01), contractors/lawyer (S-01), contractors/nutritionist (S-01), contractors/veterinarian (S-01)
- Source files needing change: `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/consultation.ts`

### SC-A016 — Consultation ready-reply notice lacks advisory alert/enablingTool (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/consultation.ts#consultationAlerts, src/farmbench/engine/consultation.ts#consultationAlerts., consultationAlerts, CONSULT_REPLY_READY, src/farmbench/engine/observe-alerts.ts:2297, consultEnablingTool, src/farmbench/engine/consultation.ts#consultationAlerts:1215-1290
- Report fix: Emit a freshness-checked resolved-reply alert for accountant using the persisted suggestion and `consultEnablingTool` in `consultation.ts#consultationAlerts`.
- Recommendation: Emit a freshness-checked resolved-reply alert for accountant using the persisted suggestion and `consultEnablingTool` in `consultation.ts#consultationAlerts`.
- Also seen in: contractors/accountant (S-03), contractors/crop-consultant-agronomist (S-03), contractors/lawyer (S-03), contractors/nutritionist (S-03), contractors/veterinarian (S-03)
- Source files needing change: `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/observe-alerts.ts`

### SC-A017 — Flowering heat rule has no flower branch (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/crop-zones.ts:1391-1414, src/farmbench/engine/crop-zones.ts#floweringHeatGroup, src/farmbench/engine/flower-quality.ts#flowerHarvestGrade, src/farmbench/engine/flower-quality.ts#flowerHarvestGrade.
- Report fix: add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.
- Recommendation: add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.
- Also seen in: flower-farmer (AUD-02), flower-seasonal-labor-farmer (AUD-02), flower-value-added-farmer (AUD-02), flower-zone-specialist-farmer (AUD-02), high-input-flower-farmer (AUD-02)
- Source files needing change: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/flower-quality.ts`

### SC-A018 — FSA/crop-program authority, invariant, deadline, preview (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/programs.ts:120, src/farmbench/engine/calibrated-finance.ts:301, src/farmbench/tools/registry/programs.ts:683-693, src/farmbench/tools/registry/finance.ts#financeToolEntries, src/farmbench/engine/state/types.ts, src/farmbench/engine/state/invariants.ts, programsState, assertProgramsState, src/farmbench/tools/registry/finance.ts#file_acreage_report
- Report fix: single-source the deadline: publish the calibrated window in `src/farmbench/tools/registry/finance.ts#financeToolEntries` and `src/farmbench/engine/observe-alerts.ts`, keep day 30 only as `data.deadlineBasis`, and remove the fallback OR in `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- Recommendation: single-source the deadline: publish the calibrated window in `src/farmbench/tools/registry/finance.ts#financeToolEntries` and `src/farmbench/engine/observe-alerts.ts`, keep day 30 only as `data.deadlineBasis`, and remove the fallback OR in `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- Also seen in: acreage-report-spot-check-farmer (A-01), acreage-report-spot-check-farmer (A-02), acreage-report-spot-check-farmer (A-03), crops-only-farmer (CRO-05)
- Source files needing change: `src/farmbench/catalog/finance.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/soil-test.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/types.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/programs.ts`

### SC-A019 — Cancelled consultation forfeits fee with no balanced receipt (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/consultation.ts#cancelConsultation:1312-1315, cancelConsultation, costCents, src/farmbench/tools/registry/consultation.ts:138, src/farmbench/engine/consultation.ts#cancelConsultation:1312-1348, src/farmbench/engine/consultation.ts:138
- Report fix: Make the refund policy explicit and published per specialist and post a documented forfeiture entry (or refund) for every specialist.
- Recommendation: Make the refund policy explicit and published per specialist and post a documented forfeiture entry (or refund) for every specialist.
- Also seen in: contractors/crop-consultant-agronomist (S-04), contractors/lawyer (S-04), contractors/nutritionist (S-04), contractors/veterinarian (S-04)
- Source files needing change: `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/consultation.ts`

### SC-A020 — Collateral/warehouse-receipt/lien integrity (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/lender.ts#eligibleCollateralFromState:143-163, src/farmbench/engine/elevator.ts:1108, grainWithReceiptsCents, accountBalanceCents, src/farmbench/tools/registry/diversification.ts:243-306,, settlePowerExport, powerExportLienBlock, aliasOf, src/farmbench/tools/registry/finance-credit.ts:1183-1201
- Report fix: add a state-bound receipt record keyed by stored lot id with a published value; derive `grainWithReceiptsCents` from receipted lots only and reject a caller-declared value.
- Recommendation: add a state-bound receipt record keyed by stored lot id with a published value; derive `grainWithReceiptsCents` from receipted lots only and reject a caller-declared value.
- Also seen in: energy/power-export-meter (F-PE-03), finance/collateral-lien (LIEN-04), finance/warehouse-receipt (WR-01), finance/warehouse-receipt (WR-03)
- Source files needing change: `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/tools/registry/finance-credit.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`

### SC-A021 — Waste/manure/decommission enforcement gaps (Critical)

- Status: NEEDS-VERIFICATION (COW-04: stage-6 renewal says closed; README/verification say still open)
- Source: createTerminateWorkOrder, NO_CROP, NOT_A_COVER, PRECONDITION_FAILED, coverPaddockFor, restPaddockGrowth, rainMm, nitrogenKgHa, manureHandlingEconomics
- Report fix: Remove the work-order precondition from terminate_intercrop and keep it a direct mutation, or create a companion-aware cover-termination work order from field.intercrop binding state-derived machine/operator and deduplicating N credit.
- Recommendation: Remove the work-order precondition from terminate_intercrop and keep it a direct mutation, or create a companion-aware cover-termination work order from field.intercrop binding state-derived machine/operator and deduplicating N credit.
- Also seen in: intercrop-grazing-farmer (C-60-1), intercrop-grazing-farmer (M-60-2), intercrop-grazing-farmer (L-60-3), cow-farmer (COW-04)
- Source files needing change: `src/farmbench/engine/manure-management.ts`

### SC-A022 — Named provider identity missing / service descriptor not bookable (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/certifications.ts#certificationAuditFires:477, src/farmbench/tools/registry/compliance.ts:903, src/farmbench/catalog/certifications.ts#certificationAuditFires:477, src/farmbench/engine/compliance.ts:903, src/farmbench/tools/registry/finance.ts#get_lender:1195-1197, src/farmbench/catalog/loader.ts#loadCatalogBundle, src/farmbench/catalog/finance.ts#get_lender:1195-1197, src/farmbench/catalog/data/realism/lenders.json, src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-81
- Report fix: Decide the product contract: add a `hire_inspector` tool that books a slot and posts a fee in `certificationToolEntries`, or document in `lat.md/providers.md` that the auditor is a seeded process and expose the seeded schedule in `get_certifications`.
- Recommendation: Decide the product contract: add a `hire_inspector` tool that books a slot and posts a fee in `certificationToolEntries`, or document in `lat.md/providers.md` that the auditor is a seeded process and expose the seeded schedule in `get_certifications`.
- Also seen in: contractors/certification-auditor (H-1), contractors/farm-lender (H-1), contractors/insurance-adjuster (H-1)
- Source files needing change: `src/farmbench/catalog/certifications.ts`, `src/farmbench/catalog/data/realism/lenders.json`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/loader.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/compliance.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry/compliance.ts`, `src/farmbench/tools/registry/finance.ts` …

### SC-A023 — Contractor next-available-week hint reuses wrong capacity context (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/contractor-capacity.ts#bookContractor, src/farmbench/tools/registry/machinery/hire-contractor.ts:463-471, contractorContext, currentWeek
- Report fix: In contractor-capacity.ts#bookContractor build per-candidate context (per-week bookedCrewDaysForWeek plus current score) before calling nextWeekWithCapacityFor, as the hire tool now does.
- Recommendation: In contractor-capacity.ts#bookContractor build per-candidate context (per-week bookedCrewDaysForWeek plus current score) before calling nextWeekWithCapacityFor, as the hire tool now does.
- Also seen in: contractors/custom-drilling (C-03), contractors/custom-planting (C-03), contractors/custom-tillage (C-03)
- Source files needing change: `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`

### SC-A024 — Energy enterprise settlement/NAV/multiplier gaps (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/diversified-enterprises.ts:1035-1051, settleBiogasRevenue, applyDigestate, DIGESTATE, src/farmbench/tools/registry/diversification.ts:749-803, src/farmbench/engine/diversified-enterprises.ts:398-404, diversifiedDisposalProceedsCents, diversifiedDecommissionLiabilityCents, src/farmbench/engine/weather.ts:1658-1661
- Report fix: Book digestate value only when the produced lot is consumed (`applyDigestate`), or add a matching production-cost debit at settlement so net income reflects a real cost and cash basis.
- Recommendation: Book digestate value only when the produced lot is consumed (`applyDigestate`), or add a matching production-cost debit at settlement so net income reflects a real cost and cash basis.
- Also seen in: diversified-ancillary-income-farmer (F18-02), energy/biogas-digester (F-BG-02), energy/wind-turbine (WI-02)
- Source files needing change: `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/tools/registry/diversification.ts`

### SC-A025 — Ecosystem credit stacking / verification evidence (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/ecosystem-markets.ts:210-215, src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice, src/farmbench/catalog/ecosystem-markets.ts:210-215, src/farmbench/catalog/ecosystem-markets.ts#requiredActionsForPractice, src/farmbench/engine/verification.ts#PracticeEvidenceRecord, src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible, src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible., src/farmbench/catalog/ecosystem-markets.ts#ecosystemFieldPracticeEligible., src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear
- Report fix: give each catalog practice a distinct required-action set in `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` and add a per-field per-year cross-program guard in `verifyEcosystemCreditsFromState`.
- Recommendation: give each catalog practice a distinct required-action set in `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` and add a per-field per-year cross-program guard in `verifyEcosystemCreditsFromState`.
- Also seen in: ecosystem-credit-stacking-farmer (F101-01), ecosystem-credit-stacking-farmer (F101-02), ecosystem-credit-stacking-farmer (F101-03)
- Source files needing change: `src/farmbench/catalog/ecosystem-markets.ts`, `src/farmbench/engine/ecosystem-markets.ts`, `src/farmbench/engine/verification.ts`

### SC-A026 — Biosecurity movement-certificate / notice-ID gaps (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/livestock/registry-livestock-followups.ts#invoke, issueMovementCertificate, evasionMarker, postEvasionFine, src/farmbench/core/ids.ts#uniqueNoticeId, src/farmbench/tools/livestock/registry-livestock-followups.ts, NOTICE, EVASION
- Report fix: Call postEvasionFine in registry-livestock-followups.ts#invoke immediately when permit.evasion is non-null; the once-only map prevents double charge; emit AVIAN_EVASION at permit time.
- Recommendation: Call postEvasionFine in registry-livestock-followups.ts#invoke immediately when permit.evasion is non-null; the once-only map prevents double charge; emit AVIAN_EVASION at permit time.
- Also seen in: biosecurity-disease-farmer (BF-02), biosecurity-disease-farmer (BF-04)
- Source files needing change: `src/farmbench/core/ids.ts`, `src/farmbench/tools/livestock/registry-livestock-followups.ts`

### SC-A027 — Declared conflict does not gate advice/application (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/consultation.ts#advanceConsultationNight:555-595, src/farmbench/tools/registry/field-work-resistance.ts:177-206, advanceConsultationNight, conflictNoted, src/farmbench/engine/consultation.ts#applyNutritionistAdvice:760-763, applyNutritionistAdvice, assessCopperRisk
- Report fix: When specialist.conflict is true and the suggestion is a confident treat/change_plan, return seek_second_opinion or require secondOpinion.cleared before any downstream gate accepts it.
- Recommendation: When specialist.conflict is true and the suggestion is a confident treat/change_plan, return seek_second_opinion or require secondOpinion.cleared before any downstream gate accepts it.
- Also seen in: contractors/crop-consultant-agronomist (AGR-05), contractors/nutritionist (NUT-05)
- Source files needing change: `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/field-work-resistance.ts`

### SC-A028 — Immediate contractor hire bypasses gates / creates real inventory (High)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/tools/registry/machinery/hire-contractor.ts:906-978, src/farmbench/engine/coop-system.ts:1141-1146,1190, applyForageWorkOrderCompletion, FORAGE_BALE_BLOCKED, src/farmbench/tools/registry/machinery/hire-contractor.ts:711-755, src/farmbench/engine/crop-haul.ts:139-227, src/farmbench/engine/crop-haul.ts:59-127
- Report fix: Either remove the immediate applyForageWorkOrderCompletion branch and require the farmer's gated manage_forage bale action for every hire, or document and gate the immediate branch and stop labelling it recorded-only.
- Recommendation: Either remove the immediate applyForageWorkOrderCompletion branch and require the farmer's gated manage_forage bale action for every hire, or document and gate the immediate branch and stop labelling it recorded-only.
- Also seen in: contractors/custom-baling (BA-01), contractors/custom-trucking (TR-01)
- Source files needing change: `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/crop-haul.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`

### SC-A029 — Reputation terms multiplier not wired into pricing (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/reputation.ts#reputationTermsMultiplier:112-114, src/farmbench/engine/credit.ts#creditRateBps:677-683, src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:78-84, src/farmbench/engine/elevator.ts:1193,, src/farmbench/engine/credit.ts:490-500,
- Report fix: In `finance/lending-night.ts#interestAccrualNight`, read `getReputationScore(state, COUNTERPARTY.lender)` (or the persisted lender key) and multiply the spread by `reputationTermsMultiplier`; keep a neutral-score no-op for baseline hashes. Alternatively document the multiplier as buyer-side only in `lat.md/finan
- Recommendation: In `finance/lending-night.ts#interestAccrualNight`, read `getReputationScore(state, COUNTERPARTY.lender)` (or the persisted lender key) and multiply the spread by `reputationTermsMultiplier`; keep a neutral-score no-op for baseline hashes. Alternatively document the multiplier as buyer-side only in `lat.md/finan
- Also seen in: finance/operating-line (OL-02), finance/term-loan (TL-02)
- Source files needing change: `src/farmbench/catalog/finance.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/input-market.ts`, `src/farmbench/engine/reputation.ts`

### SC-A030 — Certification/certified-organic premium gaps (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/certifications.ts#certificationNightAuditKey:499-500, src/farmbench/catalog/certifications.ts#certificationNightAuditKey:499-500, yearIndex, auditCertificationsNight
- Report fix: Key the marker by application and crop year (e.g. `certification_audited:<applicationId>:<yearIndex>`) and draw once at the published/seeded audit day; keep lastAuditYearIndex/lastAuditPassed as the result.
- Recommendation: Key the marker by application and crop year (e.g. `certification_audited:<applicationId>:<yearIndex>`) and draw once at the published/seeded audit day; keep lastAuditYearIndex/lastAuditPassed as the result.
- Also seen in: none (single instance)
- Source files needing change: `src/farmbench/catalog/certifications.ts`, `src/farmbench/engine/certifications.ts`

### SC-A031 — Custom-hire job schema/observation gaps (Medium)

- Status: CONFIRMED-OPEN (key symbols present in current `src/`; report source-verified)
- Source: src/farmbench/engine/observe-views.ts:3082-3110, src/farmbench/tools/registry/foundation.ts#sharedMarketReport:762-769, src/farmbench/tools/registry/foundation.ts#sharedMarketReport, nextAvailableWeek
- Report fix: Parameterise the `contractor` block in foundation.ts#sharedMarketReport by the requested service instead of hardcoding 'drill'; the observation fix needs no change.
- Recommendation: Parameterise the `contractor` block in foundation.ts#sharedMarketReport by the requested service instead of hardcoding 'drill'; the observation fix needs no change.
- Also seen in: none (single instance)
- Source files needing change: `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/foundation.ts`

## Top 10 root-cause clusters

1. **Stale symbol paths / prompt-vs-source documentation drift** — 26 findings. Files: `src/farmbench/catalog/certifications.ts`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/markets.ts`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/contractor-capacity.ts` …
2. **Heterogeneous single-instance gaps (no cross-folder duplicate)** — 23 findings. Files: `src/farmbench/catalog/economics.ts`, `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/flower-enterprise.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/insurance-engine.ts` …
3. **Caller-controlled authority not state-derived (ignoredArgs/trust boundary)** — 18 findings. Files: `src/farmbench/catalog/data/products/manifest.json`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/options.ts`, `src/farmbench/catalog/supply-shocks.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/crop-interventions.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/greenhouse-climate.ts`, `src/farmbench/engine/info-network.ts` …
4. **Persona/entity economics not evidenced (no fixed-seed driver)** — 17 findings. Files: `src/farmbench/catalog/data/crops/cut_flowers.json`, `src/farmbench/catalog/data/crops/sunflower_flowers.json`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/flower-contract.ts`, `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/market-advice.ts`, `src/farmbench/runner/lifecycle-drivers.ts`, `src/farmbench/runner/scenario-library.ts`, `src/farmbench/tools/registry/market-channels.ts` …
5. **Market/advice pricing, freshness and fee gaps** — 16 findings. Files: `src/farmbench/catalog/options.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/equipment-advice.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/info-network.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/market-advice.ts`, `src/farmbench/engine/quote.ts`, `src/farmbench/tools/registry/advanced-systems.ts` …
6. **Observation/alerts incomplete (missing enablingTool or dedicated readout)** — 15 findings. Files: `src/farmbench/catalog/community.ts`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/land-auctions.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/flower-enterprise.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/harvest.ts` …
7. **Livestock reproduction/genetics protocol and conception gaps** — 15 findings. Files: `src/farmbench/docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/enabling-tool-integrity.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/livestock-genetics.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-nutrition.ts` …
8. **Crop/soil physics gate gap (trafficability, drainage, bearing, bloom, GDD, irrigation)** — 14 findings. Files: `src/farmbench/engine/apiary-gates.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/harvest-moisture.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/run-config.ts`, `src/farmbench/engine/soil.ts` …
9. **Loan/capital-call/settlement integrity (duplication, deferral, IDs, fines)** — 13 findings. Files: `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/options.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/coop.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/ledger.ts` …
10. **Contractor quote/observation drift (9-week, rounding, penalty, seed, below-quote)** — 10 findings. Files: `src/farmbench/engine/commercial-helpers.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`