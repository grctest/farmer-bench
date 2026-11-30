# Entity-readiness OPEN findings inventory — Batch B

## Header / counts

- Result folders in scope: **81** (contractors 26, workers 23, finance 12, programs 8, certifications 6, seams 6).
- All `README.md`, `findings-and-fixes.md`, `verification.md` and `stage-*.md` documents in scope were scanned; only open-findings regions were extracted. Excluded: `Resolved since the prior audit`, `Now-resolved / reclassified`, `Verified present`, `Re-verified as functional`, `Evidence chain`, and 9 report-internal `NOW-FIXED` entries left in the open section (custom-drilling/planting/tillage C-01, C-05, C-04, DRILL-06).
- Raw OPEN findings reported: **284** (254 non-certification + 30 certification).
- Unique root causes after aggressive cross-entity dedupe: **157** (EB-001..EB-157).
- Verification status: **ALREADY-FIXED 27**, **CONFIRMED-OPEN 120**, **NEEDS-VERIFICATION 10**.
- Verification method: direct read/grep of `/workspace/farmer-bench/src` (153/162 distinct cited symbols resolve; 9 misses are proposed-new symbols such as `CATALOG_REQUIRED`, `getFlowerEnterpriseBudget`, plus stale citation `dealerFinancingDecision` whose live caller is `machinery.ts#dealerFinancingTerms:383`). No source file was edited.
- `CONFIRMED-OPEN` = cited symbol/behavior still present and gap reproduces; `ALREADY-FIXED` = current source now contains the fix the report asked for; `NEEDS-VERIFICATION` = method/economics limitation or vaguely specified cross-cutting claim not resolvable by grep.

## Recurring root-cause clusters (top 10)

Counted as unique root cause + number of other result-folder IDs carrying it. `EB` IDs below are the canonical entry; source files needing change are the shared authorities.

| Rank | EB ID | Root-cause cluster | Count | Source files needing change |
|---|---|---|---|---|
| 1 | EB-053 | No authorized fixed-seed 365-day run; profitability not runtime-probed | 11 | source-only; no runtime evidence (no dispatcher probe authorized) |
| 2 | EB-054 | Night -12 fatigue recovery still skipped for overtime/injured/night-exposed | 8 | engine/labor-system.ts:966-980,1126-1142; labor.ts:136-141,289 |
| 3 | EB-055 | Night settles wages only; penalty/premium quoted not posted | 8 | engine/labor-system.ts:1053-1078,1100-1226; labor-payroll.ts:19 |
| 4 | EB-057 | `labor-management.ts` (American) absent; British `labour-management.ts` is authority | 8 | engine/labour-management.ts:139-145 (file exists; American spelling does not) |
| 5 | EB-074 | NAV prices neighbour standing but donated points were undisclosed | 8 | community.ts#pricedStandingPoints:388,#communityReport:444-481; tools/registry/community.ts:362 |
| 6 | EB-016 | Published contractor quote surface is 9 weeks, not documented 8 | 7 | tools/registry/machinery.ts:652,1917-1918; engine/observe-views.ts:2996; hire-contractor.ts:454 |
| 7 | EB-147 | Observation bare-counter recordsComplete contradicts sale gate | 7 | observe-views.ts#salesView:675-692 (now calls certificationRecordsComplete) |
| 8 | EB-148 | Advertised flat premium prorated by enrolled acres/sale units | 7 | certifications.ts#certificationPremiumPct:258-263 |
| 9 | EB-149 | Evidence-free record call increments counter and returns OK | 7 | certifications.ts#recordCertificationPractice:737-772; certification.ts:254-263 |
| 10 | EB-150 | Engine header comment says certifications never block a sale | 7 | certifications.ts:5-9; #resolveCertificationSale:1006-1029 |

## Findings

### EB-001 — Consultation tool name `request_consultation` not provider-visible (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31; tools/registry.ts#providerVisibleTools:741-743,#exportToolSchemas:819
- Report fix: Register documented name in consultationToolEntries or update docs/prompt to canonical manage_consultation action=request
- Recommendation: Add a consultationToolEntries entry aliasing request_consultation so exportToolSchemas enumerates it.
- Also seen in: accountant S-01; crop-consultant-agronomist S-01; lawyer S-01; nutritionist S-01; veterinarian S-01

### EB-002 — Ready consult replies get notice but no advisory alert naming next tool (Medium)
- Status: ALREADY-FIXED
- Source: engine/consultation.ts#consultationAlerts:1283-1364 (advice array now covers all specialists, freshness-checked)
- Report fix: Emit freshness-checked resolved-reply alert for every specialist via consultEnablingTool
- Recommendation: None; keep the all-specialist advice alert under regression test.
- Also seen in: accountant S-03; crop-consultant S-03; lawyer S-03; nutritionist S-03; veterinarian S-03

### EB-003 — Cancelled consult forfeits fee with no balanced receipt (Medium)
- Status: ALREADY-FIXED
- Source: engine/consultation.ts#cancelConsultation:1365-1445 (losses/professional_fees forfeiture posting + notice)
- Report fix: Post documented forfeiture/reversal entry for every specialist
- Recommendation: None; retain the forfeiture-ledger regression.
- Also seen in: crop-consultant S-04; lawyer S-04; nutritionist S-04; veterinarian S-04

### EB-004 — Declared conflict does not force seek_second_opinion (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/consultation.ts#advanceConsultationNight:555-637; #applyNutritionistAdvice:760-763; field-work-resistance.ts:177-206
- Report fix: When specialist.conflict true and suggestion is confident treat/change_plan, require seek_second_opinion or secondOpinion.cleared
- Recommendation: Add a conflict gate in advanceConsultationNight and applyNutritionistAdvice; block spray/ration gates until cleared.
- Also seen in: crop-consultant-agronomist AGR-05; nutritionist NUT-05

### EB-005 — Accountant emits only projection key, no filed return / §179 election artifact (High)
- Status: CONFIRMED-OPEN
- Source: engine/consultation.ts#ConsultDeliverableKind:188; #advanceConsultationNight:566-590
- Report fix: Extend ConsultDeliverableKind and advanceConsultationNight to emit a year-stamped election/filing key, or narrow docs
- Recommendation: Add a tax_election_filing deliverable persisted to programsState.applications and consumed by a tax gate.
- Also seen in: none

### EB-006 — Prompt standing bands differ from reputationBand vocabulary (Low)
- Status: CONFIRMED-OPEN
- Source: engine/reputation.ts#reputationBand:96 vs engine/lender.ts#lenderStandingBand:993
- Report fix: Map prompt to reputationBand and note lender bands are separate; no source change needed
- Recommendation: DOC-ONLY: update lat.md/providers.md and the prompt vocabulary.
- Also seen in: none

### EB-007 — Apiary acceptance posts no booking fee (Night-only settlement) (High)
- Status: CONFIRMED-OPEN
- Source: tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts:316-474; engine/bees.ts#createApiarySystem:1613+
- Report fix: Post once-only booking fee with feePosted marker, or document fee as a Night event
- Recommendation: Add a feePosted marker on the contract and post the deposit at acceptance, consumed by createApiarySystem.
- Also seen in: none

### EB-008 — Pollination settlementRisk strings recorded but not priced (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/bees.ts#createApiarySystem:1536-1547,1567-1599; registry-apiary-contracts.ts:132,211
- Report fix: Turn riskMismatch into a priced dock or derive settlementRisk from delivery basis at settlement
- Recommendation: Apply a settlementRisk-based fee multiplier in createApiarySystem instead of notes only.
- Also seen in: none

### EB-009 — Prompt cites `pollinationOffers` as engine authority but it is tool-private (Low)
- Status: CONFIRMED-OPEN
- Source: tools/livestock/registry-apiary-contracts.ts#pollinationOffers:67; engine/bees.ts:640,694
- Report fix: Move pollinationOffers to engine/bees.ts exported, or update docs to tool-layer owner
- Recommendation: DOC-ONLY: correct lat.md/livestock.md and the prompt citation; do not duplicate the generator.
- Also seen in: none

### EB-010 — No `hire_inspector` tool; auditors seeded without bookable identity (High)
- Status: CONFIRMED-OPEN
- Source: engine/certifications.ts#certificationAuditFires:477; tools/registry/compliance.ts:903
- Report fix: Add hire_inspector tool booking a slot/fee, or document seeded process in lat.md/providers.md
- Recommendation: Expose the seeded audit schedule in get_certifications, or add a bookable inspector tool entry.
- Also seen in: none

### EB-011 — Night audit marker day-keyed so audits re-draw every night (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/certifications.ts#certificationNightAuditKey:578-579; #auditCertificationsNight:684
- Report fix: Key marker by application and crop year and draw once at seeded audit day
- Recommendation: Change key to certification_audited:<applicationId>:<yearIndex> and gate a single yearly draw.
- Also seen in: none

### EB-012 — local_csa premium requires outlet certification flag not surfaced (Low)
- Status: CONFIRMED-OPEN
- Source: engine/certifications.ts#resolveCertificationSale:899-915; #certificationOutletMatches:433-440
- Report fix: Publish outlet-certification requirement and withhold reason in reads/sale result
- Recommendation: EXPLICIT DOC-ONLY: surface outletCertification requirement and enabling channel tool in get_certifications and sale data.
- Also seen in: none

### EB-013 — next-available-week hint reuses requested week's capacity for later candidates (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/contractor-capacity.ts#bookContractor:400-408
- Report fix: Build per-candidate context as hire-contractor.ts:463-471 does
- Recommendation: Refactor bookContractor to call contractorContext per candidate week.
- Also seen in: custom-tillage C-03

### EB-014 — Prompt names nextWeekWithCapacity but live scan uses nextWeekWithCapacityFor (Low)
- Status: CONFIRMED-OPEN
- Source: engine/contractor-capacity.ts#nextWeekWithCapacity:216-227,#nextWeekWithCapacityFor:238-260
- Report fix: Retire the doc claim or route the hint through nextWeekWithCapacity
- Recommendation: DOC-ONLY: correct prompt/docs to name nextWeekWithCapacityFor.
- Also seen in: custom-planting C-02; custom-tillage C-02

### EB-015 — get_shared_market detailed contractor block hardcodes `drill` (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/foundation.ts#sharedMarketReport:762-769
- Report fix: Parameterise the contractor block by requested service
- Recommendation: Pass the requested service into the contractor block in sharedMarketReport.
- Also seen in: none

### EB-016 — Published contractor quote surface is 9 weeks, not documented 8 (Low)
- Status: CONFIRMED-OPEN
- Source: tools/registry/machinery.ts:652,1917-1918; engine/observe-views.ts:2996; hire-contractor.ts:454
- Report fix: Unify weekCount, booking horizon and published contract
- Recommendation: Set weekCount to 8 in contractorMarketView calls or update all docs/observation to 9.
- Also seen in: custom-baling BA-Q9; custom-combine-harvest CH-Q9; custom-hauling HL-Q9; custom-trucking TR-Q9; custom-spraying SP-Q9; tile-drainage TD-Q9

### EB-017 — Below-quote offered rate rejected only on future bookings (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/machinery/hire-contractor.ts:528-543 vs :682-687
- Report fix: Apply integer/>=quote validation to offeredImmediateRate
- Recommendation: Validate offeredImmediateRate in the immediate branch before pricing; ignore above-quote offers.
- Also seen in: custom-combine-harvest CH-BELOW; custom-hauling HL-BELOW; custom-trucking TR-BELOW; custom-spraying SP-BELOW

### EB-018 — Per-acre quote rounds to whole cents, not documented ceil(rateCents/10) (Low)
- Status: CONFIRMED-OPEN
- Source: engine/commercial-helpers.ts#contractorRate:16-29 (Math.round :27); machinery.ts:425-437
- Report fix: Implement dime rounding once in contractorRate (or correct docs)
- Recommendation: Change contractorRate to ceil-to-dime and keep quote/floor on that helper; DOC-ONLY alternative available.
- Also seen in: custom-combine-harvest CH-ROUND; custom-hauling HL-ROUND; custom-trucking TR-ROUND; custom-spraying SP-ROUND; tile-drainage TD-ROUND

### EB-019 — ContractorBooking.cancellationPenaltyCents has no live reader (Low)
- Status: CONFIRMED-OPEN
- Source: engine/contractor-capacity.ts:277,393; live path #cancellationPenaltyFromCostCents:456-459
- Report fix: Drop the field or recompute from locked cost
- Recommendation: Remove cancellationPenaltyCents from ContractorBooking; keep cancellationPenaltyFromCostCents as sole authority.
- Also seen in: custom-combine-harvest CH-PENALTY; custom-hauling HL-PENALTY; custom-trucking TR-PENALTY; custom-spraying SP-PENALTY; tile-drainage TD-PENALTY

### EB-020 — Compact-observation booking capacity used hardcoded `farmbench` seed (Medium)
- Status: ALREADY-FIXED
- Source: engine/observe-views.ts:3151,3174 (now options.seed ?? 'farmbench')
- Report fix: Pass options.seed into contractorWeekQuote
- Recommendation: None; add a non-default-seed regression to lock parity.
- Also seen in: custom-baling BA-OBSSEED; custom-combine-harvest CH-OBSSEED; custom-hauling HL-OBSSEED; custom-trucking TR-OBSSEED; custom-spraying SP-OBSSEED

### EB-021 — Immediate contractor hire executes real effects despite recorded-only contract (High)
- Status: CONFIRMED-OPEN
- Source: tools/registry/machinery/hire-contractor.ts:906-978 (bale),:711-755/:1082-1112 (haul),:782-904 (catalogless harvest)
- Report fix: Remove immediate real-effect branches or route them through gated farm actions
- Recommendation: Make all hires recorded-only (drop applyForageWorkOrderCompletion/applyHaulWorkOrder immediate calls); gate harvest on crops catalog.
- Also seen in: custom-combine-harvest CH-01; custom-hauling HL-01; custom-trucking TR-01

### EB-022 — Trucking distance charge applied per load without per-booking cap (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/machinery/hire-contractor.ts (trucking distance charge)
- Report fix: Cap the distance charge once per booking using a per-booking field
- Recommendation: Store a per-booking distance basis and charge once regardless of truck count.
- Also seen in: none

### EB-023 — equipmentDealerQuote has no live caller (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/quote.ts#equipmentDealerQuote:55-117
- Report fix: Call it from get_advice, buy_machine, machinery-repair, machinery-auction
- Recommendation: Wire the shared quote into every dealer tool and echo forged price keys in ignoredArgs.
- Also seen in: none

### EB-024 — Advertised 800 bps / 365-day equipment loan does not exist (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS:647; #creditRateBps
- Report fix: Add equipment_loan_800 product or correct docs to dealer_financing 1095d
- Recommendation: EXPLICIT DOC-ONLY option: correct lat.md/information-programs.md and enterprise-economics.md.
- Also seen in: none

### EB-025 — Dealer seller conflict yields hard new/used branch (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/equipment-advice.ts#dealerEquipmentRecommendation:57
- Report fix: Make preferredNew a seeded probability from bias/quality
- Recommendation: Replace boolean threshold with uniform(seed,'dealer',...) < bias*quality.
- Also seen in: none

### EB-026 — Free market read can move spot price but cap/accuracy not disclosed (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68,438-455
- Report fix: Publish the cap and source accuracy with the delivered signal
- Recommendation: DOC-ONLY: add capBps and accuracy to delivered-signal data and observation.
- Also seen in: extension-bulletin EB-01

### EB-027 — Zero cash fee but owner-hours and lag are charged (Medium)
- Status: CONFIRMED-OPEN
- Source: info-network.ts:69,59; market-advice.ts#chargeAdviceHours:153-177; info-subscriptions.ts#advisedLagDays:183-197
- Report fix: Expose owner-hour charge and D+lag; document free=cash-free only
- Recommendation: DOC-ONLY: surface chargeAdviceHours and advisedLagDays in get_advice data/observation.
- Also seen in: extension-bulletin EB-02; neighbour-coffee NC-02

### EB-028 — Economic value of noisy free read not verifiable from source (Medium)
- Status: NEEDS-VERIFICATION
- Source: no fixed-seed A/B dispatcher comparison (market-advice.ts cap only)
- Report fix: Add fixed-seed NAV comparison with/without free signal
- Recommendation: Not a code bug: obtain authorization and run a fixed-seed A/B probe; no source edit.
- Also seen in: extension-bulletin EB-03; neighbour-coffee NC-03

### EB-029 — Accuracy/bias and 0.15 band floor come from fixed table (Low)
- Status: CONFIRMED-OPEN
- Source: info-network.ts:296,337-376; #MIN_ADVICE_ERROR_BAND_MULTIPLIER
- Report fix: No code fix; add regression that forged accuracy cannot change band
- Recommendation: DOC-ONLY: correct docs to state accuracy is table-derived, not caller-set.
- Also seen in: extension-bulletin EB-04; neighbour-coffee NC-04

### EB-030 — No named lender; lenders.json stub unreferenced (High)
- Status: CONFIRMED-OPEN
- Source: catalog/data/realism/lenders.json; tools/registry/finance.ts#get_lender:1195-1197
- Report fix: Add lenders catalog domain loaded by loadCatalogBundle and consumed by get_lender
- Recommendation: Add a named lender catalog row and bind provenance into the catalog hash.
- Also seen in: none

### EB-031 — Full package terms require paid accountant artifact, not six self-filed documents (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/finance-credit.ts#file_lender_package:506-563; consultation.ts:566-589
- Report fix: Publish artifact dependency in file_lender_package result and get_lender
- Recommendation: EXPLICIT DOC-ONLY: expose the lender_doc artifact prerequisite in both read surfaces.
- Also seen in: none

### EB-032 — verify_field creates synthetic work order with literal STANDALONE-AUDIT id, bypassing capacity (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/scheduler.ts#verify_field:773-798
- Report fix: Route through activateOperationWorkOrder and refuse when no qualified machine/operator
- Recommendation: Call the capacity-aware activation helper and require a qualified free resource.
- Also seen in: none

### EB-033 — Compliance docs list six check kinds while tool admits eight (Low)
- Status: CONFIRMED-OPEN
- Source: engine/state/foundation-seams.ts#VERIFY_CHECK_KINDS:60; lat.md/compliance-trade.md:55
- Report fix: Update lat.md/compliance-trade.md to list all eight kinds
- Recommendation: DOC-ONLY: enumerate all eight VERIFY_CHECK_KINDS and note stand-alone audits.
- Also seen in: none

### EB-034 — Prompt cites engine helpers as registered residue-lab tools (Low)
- Status: CONFIRMED-OPEN
- Source: engine/food-safety.ts#residueTestRequired:42,#residueTestOutcome:132; registry tool entries :362
- Report fix: Correct prompt and lat.md/tool-catalog.md to cite three registered tool names
- Recommendation: DOC-ONLY: update citations to run_residue_test/cancel_residue_test/clear_honey_residue.
- Also seen in: none

### EB-035 — cancel_residue_test cannot cancel a pending screen (Low)
- Status: CONFIRMED-OPEN
- Source: tools/registry/food-safety-residue-lab.ts#cancelResidueTest:256-297
- Report fix: Rename to get_residue_result or implement staged request with dueDay/cancel gate
- Recommendation: Implement a staged request with dueDay and a cancel marker gating fee posting.
- Also seen in: none

### EB-036 — No named adjuster person; service descriptor not a provider identity (High)
- Status: CONFIRMED-OPEN
- Source: engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-81
- Report fix: Add named adjuster to insurance catalog or relabel descriptor
- Recommendation: Add a catalogued adjuster identity with contact/service area/response band.
- Also seen in: none

### EB-037 — Prompt CLAIM_LATE code emitted as INSURANCE_CLAIM_LATE on notice (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/insurance.ts#report_crop_loss:425-434; tools/tool-codes.ts:203,287
- Report fix: Standardize on one published code in report_crop_loss and docs
- Recommendation: Return the same code on notice and tool result; keep both registered during transition.
- Also seen in: none

### EB-038 — 60-day appeal window anchored on denial day, not reported loss day (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/insurance.ts#appeal_insurance_denial:639; insurance-engine.ts:419,602
- Report fix: Consume claimLossDay from claimDenialNotice and pass absolute day
- Recommendation: Pass claimLossDay into insuranceAppealDecision; keep denial day for audit.
- Also seen in: none

### EB-039 — Blocked contract verdict omitted by spot/specialty sale outlets (Medium)
- Status: CONFIRMED-OPEN
- Source: markets-specialty.ts; markets-tool-sell-spot.ts (no contractReviewBlock call)
- Report fix: Call contractReviewBlock beside lienSaleGuard in both sale handlers
- Recommendation: Add contractReviewBlock(state) to both outlet sale paths.
- Also seen in: none

### EB-040 — Basis/HTA/options advice cannot change any settlement (High)
- Status: CONFIRMED-OPEN
- Source: engine/market-advice.ts#adviceSalePriceMultiplier:438-455, #ADVICE_SALE_PRICE_CAP_BPS:68
- Report fix: Add topic-specific settlement bridges or publish advisoryOnly:true
- Recommendation: Add contract-tool consumers for basis/HTA signals, or mark non-price topics advisoryOnly.
- Also seen in: none

### EB-041 — Published analyst fee is state-contingent (subscription waiver) (Medium)
- Status: CONFIRMED-OPEN
- Source: info-network.ts:115-123; info-subscriptions.ts#advisedVisitCostCents:165-175
- Report fix: Document waiver and keep effective costCents in get_advice data
- Recommendation: EXPLICIT DOC-ONLY: surface coveredBySubscription and effective cost in profile/observation.
- Also seen in: none

### EB-042 — Two freshness clocks published but not distinctly labelled (Medium)
- Status: CONFIRMED-OPEN
- Source: info-advice.ts:69; market-advice.ts:60,299-300,419-421
- Report fix: Publish both clocks distinctly and alert on out-of-window sales
- Recommendation: Add distinct expiresAt/signalExpiry fields and a stale-sale alert.
- Also seen in: none

### EB-043 — Economic value of 50,000c read cannot be established from source (Medium)
- Status: NEEDS-VERIFICATION
- Source: ADVICE_SALE_PRICE_CAP_BPS=100; no fixed-seed advice probe
- Report fix: Add fixed-seed A/B NAV regression
- Recommendation: Not a code bug: run fixed-seed advice-led vs baseline comparison.
- Also seen in: none

### EB-044 — Standing-neutral advice relationship not explicitly disclosed (Low)
- Status: CONFIRMED-OPEN
- Source: info-advice.ts:270; market-advice.ts:272-281
- Report fix: Publish standingEffect:'none' in get_advice data
- Recommendation: Add standingEffect:'none' to get_advice data and observation.
- Also seen in: none

### EB-045 — Paid frost advice gates harvest but storm/heat alerts do not gate work (Medium)
- Status: CONFIRMED-OPEN
- Source: info-advice.ts:102-151; tools/registry-work-orders.ts:442-466
- Report fix: Extend work-order advice gate to storm/heat or mark advisoryOnly
- Recommendation: Add a signalRef on work-order activation consumed by fresh weather signals for storm/heat.
- Also seen in: none

### EB-046 — Weather topics never create decision-usable delivered signal (Medium)
- Status: CONFIRMED-OPEN
- Source: info-advice.ts:564-575,628-639
- Report fix: Stage weather signal via makePendingAdviceRequest or mark advisory-only
- Recommendation: Wire weather topics into the pending/delivered-signal pipeline or label advisoryOnly in schema.
- Also seen in: none

### EB-047 — 2,000c per-visit fee vs separate 18,000c subscription (Medium)
- Status: CONFIRMED-OPEN
- Source: info-network.ts:125-133; info-subscriptions.ts:46-58,164-175
- Report fix: Rename field or document both instruments
- Recommendation: EXPLICIT DOC-ONLY: document both fee and subscription in get_advice data and lat.md.
- Also seen in: none

### EB-048 — Fidelity chain tightens published band, not physical risk rate (Low)
- Status: CONFIRMED-OPEN
- Source: info-advice.ts:462-486
- Report fix: Document chain as confidence-tightener
- Recommendation: DOC-ONLY: clarify that paid fidelity narrows intervals, not physical storm/frost probability.
- Also seen in: none

### EB-049 — Tile settlement debits `structures`, not `contractor_expense` (Low)
- Status: CONFIRMED-OPEN
- Source: hire-contractor.ts:1120; coop-system.ts:1164
- Report fix: Document capitalisation or use contractor_expense consistently
- Recommendation: DOC-ONLY: document capital-account posting and its single NAV reflection.
- Also seen in: none

### EB-050 — Union advice gates payroll payment only; no wage/condition term changes (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/labor-payroll.ts:51; information-programs.md:67
- Report fix: Wire unionRepLabourBlock into labor.ts or document strictly as payroll gate
- Recommendation: EXPLICIT DOC-ONLY option available; otherwise persist a wage/condition term consumed by payroll.
- Also seen in: none

### EB-051 — Routed union_notice calls engine directly, not registered consult tool (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/letters.ts#letterDispatcher:49-59
- Report fix: Resolve via findTool('consult_union_rep') and invoke, or keep disclosed direct path
- Recommendation: Keep dedupe on requestKey and document direct-engine delegation as authoritative.
- Also seen in: none

### EB-052 — Legacy union replies without expiry stamps stay fresh forever (Low)
- Status: CONFIRMED-OPEN
- Source: engine/consultation.ts#unionRepLabourAdvice:1088-1091
- Report fix: Derive conservative expiry from arrival stamps + STALE_ADVICE_DAYS
- Recommendation: Replace Number.POSITIVE_INFINITY with addInfoDays(arrival, STALE_ADVICE_DAYS) bounded by horizon.
- Also seen in: none

### EB-053 — No authorized fixed-seed 365-day run; profitability not runtime-probed (High)
- Status: NEEDS-VERIFICATION
- Source: source-only; no runtime evidence (no dispatcher probe authorized)
- Report fix: Obtain operator authorization for minimal fixed-seed public-dispatcher probe
- Recommendation: Not a code bug: authorize and execute a fixed-seed run; no source edit.
- Also seen in: cooperative-rep CR-NORUN; elevator-buyer EL-NORUN; field-worker FW-07; livestock-worker LW-06; logistics-driver LG-06; machine-operator MO-05; milker MK-05; spray-hand SH-06; stockperson SP-05; neighbour-farmer NF-04

### EB-054 — Night -12 fatigue recovery still skipped for overtime/injured/night-exposed (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/labor-system.ts:966-980,1126-1142; labor.ts:136-141,289
- Report fix: Apply NIGHT_FATIGUE_RECOVERY_POINTS to all surviving employed hands and charge exposure separately
- Recommendation: Remove the overtime/injury/night-exposure exclusions or document them as intended policy.
- Also seen in: field-worker FW-04; livestock-worker LW-03; logistics-driver LG-03; machine-operator MO-02; milker MK-03; spray-hand SH-04; stockperson SP-03

### EB-055 — Night settles wages only; penalty/premium quoted not posted (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/labor-system.ts:1053-1078,1100-1226; labor-payroll.ts:19
- Report fix: Document two-phase settlement (accrue at Night, debit at pay_payroll)
- Recommendation: DOC-ONLY: document the accrual/debit split and comp-claim posting.
- Also seen in: field-worker FW-05; livestock-worker LW-04; logistics-driver LG-04; machine-operator MO-03; milker MK-04; spray-hand SH-05; stockperson SP-04

### EB-056 — Specialty/comp/authority state lives on workerSeams, not WorkerState (Low)
- Status: CONFIRMED-OPEN
- Source: workforce.ts#setSpecialty:930-950,247-249; labor.ts:55-104
- Report fix: Correct doc/prompt wording to cite workerSeams.specialty
- Recommendation: DOC-ONLY: fix prompt/doc wording; do not fabricate WorkerState.specialty.
- Also seen in: livestock-worker LW-02; logistics-driver LG-SEAM; milker MK-01; stockperson SP-SEAM

### EB-057 — `labor-management.ts` (American) absent; British `labour-management.ts` is authority (Low)
- Status: CONFIRMED-OPEN
- Source: engine/labour-management.ts:139-145 (file exists; American spelling does not)
- Report fix: Cite createLaborSystem or correct doc citations
- Recommendation: DOC-ONLY: correct all American-spelling citations to labour-management.ts.
- Also seen in: equipment-operator OPE-05; farm-owner OWN-06; foreman FOR-03,FOR-05; livestock-worker LW-05; logistics-driver LG-05; machine-operator MO-01; spray-hand SH-01

### EB-058 — Wage band enforced only when catalog present; fallback allows out-of-band (Low)
- Status: CONFIRMED-OPEN
- Source: tools/registry/labor.ts:431-469; labour-management.ts:139-145; labour.json
- Report fix: Make labour catalog mandatory or fail closed with CATALOG_REQUIRED
- Recommendation: Require catalog wage bands in dispatcher context; reject hires when bands absent.
- Also seen in: field-worker FW-01; livestock-worker LW-01; logistics-driver LG-01

### EB-059 — Stale wage-band numbers in operator prompt (Low)
- Status: CONFIRMED-OPEN
- Source: labour-management.ts:139-145; ROLE_WAGE_BAND.operator
- Report fix: Correct prompt/docs to 1800-3200c for operator
- Recommendation: DOC-ONLY: cite ROLE_WAGE_BAND as resolver and correct the 1500c floor.
- Also seen in: none

### EB-060 — Cold-start/calibration citation drift to scheduler/index.ts (Low)
- Status: CONFIRMED-OPEN
- Source: machinery-system.ts:320,810,1002; scheduler/machine-capability.ts:235
- Report fix: Cite machinery-system.ts/machine-capability.ts or remove scheduler/index.ts claim
- Recommendation: DOC-ONLY: correct the design-doc citation.
- Also seen in: none

### EB-061 — Terminal owner outcome not observable in get_owner_status (Medium)
- Status: CONFIRMED-OPEN
- Source: wellbeing-system.ts#ownerStatusPayload:434-492; tools/registry/observe.ts:1584-1597
- Report fix: Add ownerLifecycle input and publish terminal distinction
- Recommendation: Pass state.extendedSystems?.ownerLifecycle into ownerStatusPayload and publish status/terminal flag.
- Also seen in: none

### EB-062 — Off-farm income has no cited ledger posting (Medium)
- Status: CONFIRMED-OPEN
- Source: household-system.ts:40-49; labor-system.ts:571-638
- Report fix: Post cash credit keyed by day or document as non-cash
- Recommendation: Post debit ancillary_income / credit cash once per day when owner available.
- Also seen in: none

### EB-063 — Stale symbol name OWNER_WORK_OUTCOME in prompt (Low)
- Status: CONFIRMED-OPEN
- Source: engine/labor.ts#OwnerWorkOutcome:554,#ownerWorkOutcome:573
- Report fix: Correct prompt/docs to actual symbol names
- Recommendation: DOC-ONLY: replace OWNER_WORK_OUTCOME with OwnerWorkOutcome/ownerWorkOutcome.
- Also seen in: none

### EB-064 — Owner_operator band provisional (estimate provenance) (Low)
- Status: CONFIRMED-OPEN
- Source: engine/labor.ts#OWNER_OPERATOR_BANDS:437-440
- Report fix: Calibrate the band or flag provisional in docs
- Recommendation: DOC-ONLY: label the 12h/1.5x band provisional pending calibration.
- Also seen in: none

### EB-065 — Dual hour accounting (wellbeing vs workerSeams) (Low)
- Status: CONFIRMED-OPEN
- Source: scheduler/capacity.ts:382-384; labor.ts:503-511
- Report fix: Document dual accounting or unify owner hours
- Recommendation: DOC-ONLY: document both stores in lat.md/machinery-labor.md and observation.
- Also seen in: none

### EB-066 — Flower cut books no per-cut hours from stem rate (Critical)
- Status: ALREADY-FIXED
- Source: labor.ts#flowerCutHoursForAcres:187,#FLOWER_CUT_HOURS_PER_ACRE:19; labor-system.ts:832-845
- Report fix: Add flower_cut operation with stemCutRate and derive booked hours
- Recommendation: None; verify cut-hours/fatigue gating regression stays.
- Also seen in: flower-cutting-crew F-01

### EB-067 — No flower-cutting specialty or operation mapping (High)
- Status: ALREADY-FIXED
- Source: workforce.ts#WORKER_SPECIALTIES:34 (flower_cutter); scheduler/index.ts:252; task-assignments.ts:448
- Report fix: Add flower_cutter specialty and flower_cut operation mapping
- Recommendation: None; retain qualification regression.
- Also seen in: flower-cutting-crew F-02

### EB-068 — Owner labour settles at zero hours at Night (High)
- Status: ALREADY-FIXED
- Source: labor-system.ts:832-845,938 (ownerLaborCostCents fed by order hours)
- Report fix: Pass booked cut hours into ownerLaborCostCents
- Recommendation: None; retain positive owner-cost regression.
- Also seen in: flower-cutting-crew F-03

### EB-069 — No standing-duty/task kind for flower cut (High)
- Status: ALREADY-FIXED
- Source: task-assignments.ts#TASK_KIND_SPECS:159 (flower_cut); workforce.ts:94,122
- Report fix: Add flower_cut_round duty kind and expose in observation
- Recommendation: None; retain duty-observation regression.
- Also seen in: flower-cutting-crew F-04

### EB-070 — PPE/heat safety not flower-cut specific (no cut_gloves) (Medium)
- Status: CONFIRMED-OPEN
- Source: labour-compliance.ts#PPE_PROFILES:132-157 (no cut_gloves); labor-system.ts:218-220
- Report fix: Add cut_gloves profile and require it plus heatInjuryFactor in flower_cut gate
- Recommendation: Add cut_gloves to PPE_PROFILES and enforce in the flower_cut activation gate.
- Also seen in: none

### EB-071 — Skill is value multiplier, not shared hours source (Low)
- Status: CONFIRMED-OPEN
- Source: crop-completion.ts:1342 (workerSkillFactor) vs labor.ts hours authority
- Report fix: Source the value multiplier from the per-cut hours authority
- Recommendation: Replace workerSkillFactor with a factor derived from the shared booked-hours value.
- Also seen in: none

### EB-072 — Co-op premium gated by trusted buyer band (>=85) not neighbour band (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/community.ts:534-542; reputation.ts:96-103; markets.json:46
- Report fix: Use the published neighbour band for the co-op premium
- Recommendation: Switch the premium gate to the neighbour standing band with published threshold.
- Also seen in: none

### EB-073 — Community authority defaults to ORG_OWNER_ID when actingAs omitted (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/community.ts:184-191
- Report fix: Run canSupervise for the owner fallback as well
- Recommendation: Remove the owner bypass so canSupervise always applies.
- Also seen in: none

### EB-074 — NAV prices neighbour standing but donated points were undisclosed (Low)
- Status: ALREADY-FIXED
- Source: community.ts#pricedStandingPoints:388,#communityReport:444-481; tools/registry/community.ts:362
- Report fix: Publish pricedStanding/donatedPoints and correct NAV description
- Recommendation: None; verify the split stays in observation.
- Also seen in: cooperative-rep NB-03; food-bank NB-03; landlord-hansen NB-03; neighbour-creek NB-03; neighbour-farmer NB-03; neighbour-orchard NB-03; neighbour-town NB-03

### EB-075 — Named buyer key has no catalog row or named contact (Medium)
- Status: CONFIRMED-OPEN
- Source: reputation.ts:20-27; markets.json:26; buyer-standing.ts:31-35; community.ts:357
- Report fix: Add a named buyer catalog row with shift
- Recommendation: Add an elevator-staff catalog identity consumed by get_community and buyer standing.
- Also seen in: none

### EB-076 — NPC slot contention aggregates one lead competitor (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/competitor-arena.ts:104-137
- Report fix: Have each catalog competitor reserve slots
- Recommendation: Iterate catalog.competitors instead of competitors[0] in slot contention.
- Also seen in: none

### EB-077 — 10-hour constant feeds queue cost while gate uses catalog deliverySlots (Low)
- Status: CONFIRMED-OPEN
- Source: elevator.ts:43,149-174; tools/registry/logistics.ts:625-636,1195-1206
- Report fix: Rename the constant or document it as cost-only
- Recommendation: DOC-ONLY: clarify that OUT_OF_HOURS uses catalog deliverySlots, not the 10h constant.
- Also seen in: none

### EB-078 — buildSettlementTicket returns a pure receipt with no id (Low)
- Status: CONFIRMED-OPEN
- Source: elevator.ts:871-935; tools/registry/logistics.ts:1325-1351; state/invariants.ts:644-674
- Report fix: Persist a ticket id and replay guard in the co-op path
- Recommendation: Return a persisted ticket id and rely on the single replay-guard authority.
- Also seen in: none

### EB-079 — 1.5x vague-instruction multiplier separate from 1.25x onboarding ramp (Medium)
- Status: CONFIRMED-OPEN
- Source: task-assignments.ts:190,918; scheduler/capacity.ts:48-55; labour-ramp.ts:20,87-95
- Report fix: Document as chore-pricing-only or consume combined factor in capacity
- Recommendation: Make capacityResourcesForState consume ramp*clarity from persisted instruction quality.
- Also seen in: none

### EB-080 — soil_test writes full record gated by availableAt at read time (Medium)
- Status: CONFIRMED-OPEN
- Source: soil-test.ts:318,399-420,440-451; observe-alerts.ts:2201-2212
- Report fix: Describe availableAt read-gating in design doc or publish pendingSoilTests
- Recommendation: DOC-ONLY: document read-gating; optionally add a pending count.
- Also seen in: none

### EB-081 — WORKER_SPECIALTIES/CERT_EXAM_IDS documented as field-work relevant (Low)
- Status: CONFIRMED-OPEN
- Source: task-assignments.ts:55-135; workforce.ts:29-37
- Report fix: Correct doc note: field work uses skill floor only
- Recommendation: DOC-ONLY: state specialties/certs apply only to mapped machine/spray/dairy/care operations.
- Also seen in: none

### EB-082 — Foreman durability not runtime-probed (Medium)
- Status: NEEDS-VERIFICATION
- Source: worker-performance.ts:191-229; delegation.ts
- Report fix: Add fixed-seed regression snapshotting seams across tick/year boundary
- Recommendation: Not a code bug: run fixed-seed durability probe and commit snapshot.
- Also seen in: none

### EB-083 — Foreman allowlist at tool layer, blocklist at scheduler/delegation (Low)
- Status: CONFIRMED-OPEN
- Source: delegation.ts:428-455; tools/registry/labor.ts:1164,622
- Report fix: Correct prompt wording
- Recommendation: DOC-ONLY: describe allowlist/blocklist split accurately.
- Also seen in: none

### EB-084 — Stale availability comment claims 0.9 neutral factor (Low)
- Status: CONFIRMED-OPEN
- Source: engine/input-market.ts:622-628
- Report fix: Document 0.5 availability and 1.0 service-fee at neutral
- Recommendation: DOC-ONLY: update the comment to cite supplierStandingFactor and reputationServiceFeeMultiplier.
- Also seen in: none

### EB-085 — Named-lessor standing not used in open_negotiation (High)
- Status: CONFIRMED-OPEN
- Source: tools/registry/advanced-systems.ts:383-388; reputation.ts#landlordReputationKey:167-180; scoring.ts:426
- Report fix: Resolve via landlordReputationKey(state, subjectId) and publish resolved key
- Recommendation: Replace COUNTERPARTY.landlord read with landlordReputationKey in open_negotiation.
- Also seen in: landlord LD-01

### EB-086 — Named-lease clawback cash-capped and coarsely triggered (Medium)
- Status: CONFIRMED-OPEN
- Source: lease-engine.ts:1297-1359; finance/transfers-night.ts:317-323
- Report fix: Post full clawback to accounts_payable when cash short; trigger by restriction code + crop
- Recommendation: Change applyLeaseClawback to post AP on shortfall and tighten transfers-night trigger.
- Also seen in: landlord LD-03

### EB-087 — Lapsed negotiation session has no reopen path (Medium)
- Status: CONFIRMED-OPEN
- Source: advanced-systems.ts:137-162; financial-lifecycle.ts:211; negotiation.ts:380-385
- Report fix: Add a reopen path for lapsed session or fresh-id recovery
- Recommendation: Add a session-reopen action preserving the negotiation id.
- Also seen in: none

### EB-088 — No consolidated parlour-crew observation (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/observe-views.ts:1972-2030,2222-2384
- Report fix: Add a parlour-crew observation slice
- Recommendation: Build a combined milkings/tank temp/SCC/withdrawal view.
- Also seen in: none

### EB-089 — sensitive_crop flag / missing dedicated neighbour counterparty key (Low)
- Status: CONFIRMED-OPEN
- Source: neighbours.json; reputation.ts:18-42; community.ts:303-329
- Report fix: Correct doc note about sensitive_crop and dynamic neighbour keys
- Recommendation: DOC-ONLY: describe spray relevance as farm-kind/proximity based.
- Also seen in: none

### EB-090 — Processor outlet ignores the term multiplier (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/markets.ts:1300-1303,1376-1378; buyer-standing.ts:115
- Report fix: Apply processorStanding.termsMultiplier to a documented processor term
- Recommendation: Read and apply termsMultiplier in send_to_processing and expose in data.
- Also seen in: none

### EB-091 — Processor is a global key, not per-processor catalog id (Low)
- Status: CONFIRMED-OPEN
- Source: reputation.ts:28; catalog neighbours.json/landlords.json
- Report fix: Add processors.json and resolve processor:<id> at sale boundary
- Recommendation: Add a processor catalog domain with per-id reputation keys and global fallback.
- Also seen in: none

### EB-092 — Observation omits exact applied processor multiplier (Low)
- Status: CONFIRMED-OPEN
- Source: observe-views.ts:754-763; buyer-standing.ts:100-113; markets.ts:1351-1378
- Report fix: Expose the same getBuyerStanding priceMultiplier and overlays in observation
- Recommendation: Use getBuyerStanding(state, COUNTERPARTY.processor) in the observation counterparty builder.
- Also seen in: none

### EB-093 — Cert-equivalence wording stricter than code (spray_hand) (Medium)
- Status: CONFIRMED-OPEN
- Source: scheduler/index.ts:334-341,373-377; field-work.ts:218
- Report fix: Correct tool description to match effectiveSpecialty cert-equivalence
- Recommendation: DOC-ONLY: align the description with the cert-equivalence rule.
- Also seen in: none

### EB-094 — Wind/hive/neighbour conditions partly advisory (Medium)
- Status: CONFIRMED-OPEN
- Source: field-work.ts:218; spray-ticket-terms.ts:221-284
- Report fix: Hard-block in strict mode or mark advisory in standard mode
- Recommendation: Wire bad-condition exposure into the standard-mode gate with explicit labeling.
- Also seen in: none

### EB-095 — `stockperson` absent from SPECIALTY_FOR_OPERATION (Medium)
- Status: CONFIRMED-OPEN
- Source: scheduler/index.ts:238-255; task-assignments.ts:437-447; workforce.ts:110-119
- Report fix: Add stockperson to SPECIALTY_FOR_OPERATION or document care-task binding
- Recommendation: DOC-ONLY: describe the SPECIALTY_FOR_CARE_TASK binding as authoritative.
- Also seen in: none

### EB-096 — BCS/FEC/quarantine diagnostics are herd-view values, not persisted records (Medium)
- Status: CONFIRMED-OPEN
- Source: care.ts:158,368,561,583; observe-views.ts:1972-2030
- Report fix: Persist distinct diagnostic records for these values
- Recommendation: Add persisted diagnostic records and source observation from them.
- Also seen in: none

### EB-097 — whatIf lender readout publishes caller-influenced rateBps (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/finance.ts:1096-1102,1219,1173
- Report fix: Compute top-level rateBps from persisted rating; move hypothetical under data
- Recommendation: Split top-level authoritative rate from data.hypothetical derived values.
- Also seen in: none

### EB-098 — Lien sale-outlet enumeration (informational) (Low)
- Status: NEEDS-VERIFICATION
- Source: lender.ts#lienSaleGuard call sites; tool-codes.ts:398
- Report fix: None (informational)
- Recommendation: NO REPORT FIX: no code change; re-run outlet enumeration if livestock collateral becomes pledgeable.
- Also seen in: none

### EB-099 — Alias tool names absent from fallback arg map (Low)
- Status: ALREADY-FIXED
- Source: tools/registry/finance-credit.ts:1183-1201; fallback args JSON tools map (now present)
- Report fix: Add alias names to JSON tools map
- Recommendation: None; verify alias arg keys stay in the schema map.
- Also seen in: none

### EB-100 — Shadow `coop_capital_call` posted cash immediately (High)
- Status: ALREADY-FIXED
- Source: tools/registry/finance.ts:1753-1810 (now requires outstanding scheduled item)
- Report fix: Remove shadow path or delegate to engine schedule
- Recommendation: None; retain the NO_OUTSTANDING_CALL regression.
- Also seen in: none

### EB-101 — Agent-authored second coop call in same year (High)
- Status: ALREADY-FIXED
- Source: tools/registry/finance.ts:1900-1935 (CALL_ALREADY_SCHEDULED guard)
- Report fix: Reject a second call item for the same due year
- Recommendation: None; retain the duplicate-call regression.
- Also seen in: none

### EB-102 — No agent deferral action; cap reached auto-defaults (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/coop.ts#COOP_CALL_DEFERRAL_CAP:41; coop-system.ts:292-334
- Report fix: Add defer_coop_call or emit DEFERRAL_CAP_REACHED non-destructively
- Recommendation: A specific code now exists but the cap still applies default; make the fourth attempt non-destructive.
- Also seen in: none

### EB-103 — Coop call/deferral observability incomplete (Medium)
- Status: CONFIRMED-OPEN
- Source: observe-alerts.ts#NOTICE_TOOL_BY_CODE:2380 (no COOP codes); coop-system.ts:252-258
- Report fix: Add deferral count/enablingTool and register both codes
- Recommendation: Register COOP_CAPITAL_CALL_DEFERRED and COOP_CALL_DEFAULT in NOTICE_TOOL_BY_CODE.
- Also seen in: none

### EB-104 — Deferral pinned to day 365 can strand a call (Low)
- Status: ALREADY-FIXED
- Source: coop-system.ts:318-326 (year-wrap arithmetic now used)
- Report fix: Wrap dueYearIndex when clock.day+7>365
- Recommendation: None; retain the year-boundary regression.
- Also seen in: none

### EB-105 — Prompt insurance deadlines stale (15/137/200 vs 74/196/227) (Medium)
- Status: CONFIRMED-OPEN
- Source: insurance-engine.ts:171-175; calibrated-finance.ts#RMA_DEADLINES
- Report fix: Update prompt/design citation to calibrated deadlines
- Recommendation: DOC-ONLY: relabel 15/137/200 as legacy fallback.
- Also seen in: none

### EB-106 — Fraud fine skipped when cash insufficient (Medium)
- Status: ALREADY-FIXED
- Source: finance/insurance-night.ts:184-211 (accounts_payable portion now posted)
- Report fix: Post fine as payable when cash short
- Recommendation: None; retain insolvent-fine regression.
- Also seen in: none

### EB-107 — Insurance entity economics not evidenced (Medium)
- Status: NEEDS-VERIFICATION
- Source: no fixed-seed insurance driver/lens
- Report fix: Add driver/lens in runner/lifecycle-drivers.ts
- Recommendation: Not a code bug: add and execute an insurance cash/claim lens.
- Also seen in: none

### EB-108 — Adjuster standing-neutral contradicting prompt stage 6 (Medium)
- Status: CONFIRMED-OPEN
- Source: insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-68 (standingNeutral:true)
- Report fix: Update prompt/design doc or add standing-linked premium
- Recommendation: DOC-ONLY: disclose the neutral descriptor in the design doc.
- Also seen in: none

### EB-109 — Microloan readout understates obligation (annualInterestBps 0) (Medium)
- Status: ALREADY-FIXED
- Source: tools/registry/finance.ts:506-517 (periodRatePct/chargedThroughDay published)
- Report fix: Publish periodRatePct/periodDays/annual-equivalent
- Recommendation: None; retain readout regression.
- Also seen in: none

### EB-110 — Microloan id reuse after same-day repayment (Medium)
- Status: ALREADY-FIXED
- Source: engine/finance.ts:655-663 (emergency_micro_seq monotonic counter)
- Report fix: Derive sequence from monotonic counter
- Recommendation: None; retain draw-repay-draw regression.
- Also seen in: none

### EB-111 — No integrated per-cut flower enterprise budget result (High)
- Status: ALREADY-FIXED
- Source: flower-enterprise.ts#flowerEnterpriseBudget:72-136; diversification.ts:640 (live tool caller)
- Report fix: Expose through a read-only tool with live caller
- Recommendation: None; retain budget reconcile regression.
- Also seen in: flower-enterprise-budget FBE-02 (same folder)

### EB-112 — Flower margin invisible to agent (High)
- Status: ALREADY-FIXED
- Source: flower-enterprise.ts#flowerEnterpriseObservation:138-173; observe-views.ts:3061
- Report fix: Add flowerEnterprise observation view
- Recommendation: None; retain observation regression.
- Also seen in: flower-enterprise-budget FBE-03

### EB-113 — Per-cut costs not posted from live work order (High)
- Status: ALREADY-FIXED
- Source: labor.ts#postFlowerCutLabour:216; crop-completion.ts:1419 (now called)
- Report fix: Call postFlowerCutLabour from crop-completion
- Recommendation: None; retain balanced posting regression.
- Also seen in: flower-enterprise-budget FBE-04

### EB-114 — No flower demand-capacity gate or headroom (High)
- Status: CONFIRMED-OPEN
- Source: flower-enterprise.ts (no headroom/demand cap)
- Report fix: Add bounded demand-capacity gate and expose headroom
- Recommendation: Add a florist demand cap with specific rejection code and unsold/cull fallback settlement.
- Also seen in: none

### EB-115 — Term readout prices every contract off the corn quote (Medium)
- Status: ALREADY-FIXED
- Source: tools/registry/quotes.ts:682-686 (now spotForCrop(contract.cropId))
- Report fix: Resolve marketPrice per contract cropId
- Recommendation: None; retain soybean-contract regression.
- Also seen in: none

### EB-116 — Force-majeure claim readout is caller-labelled (Medium)
- Status: CONFIRMED-OPEN
- Source: tools/registry/quotes.ts:690
- Report fix: Derive flags from state applications; echo caller flags in ignoredArgs
- Recommendation: Read persisted evidence from programsState.applications.
- Also seen in: none

### EB-117 — Settlement symbol attribution stale (informational) (Low)
- Status: CONFIRMED-OPEN
- Source: specialty-contracts.ts:169-183; market-sale-paths.ts:98; timing-curves.ts:1036
- Report fix: None in code; update audit citations
- Recommendation: DOC-ONLY: correct the audit citations only.
- Also seen in: none

### EB-118 — Underscore constants are aliases, not divergent table (informational) (Low)
- Status: CONFIRMED-OPEN
- Source: markets.ts:88-111; market-system.ts
- Report fix: None; if consolidating update consumer name first
- Recommendation: DOC-ONLY: no code change required.
- Also seen in: none

### EB-119 — Repeated request_credit duplicates the loan (Critical)
- Status: ALREADY-FIXED
- Source: tools/registry/finance-credit.ts:195 (DUPLICATE_CREDIT_REQUEST guard)
- Report fix: Reject pending disbursement of same product/year
- Recommendation: None; retain duplicate-request regression.
- Also seen in: none

### EB-120 — Supplier hold writes authoritative commercial denial (High)
- Status: ALREADY-FIXED
- Source: tools/registry/finance-credit.ts:286-312 (SUPPLIER_HOLD excluded from denial marker)
- Report fix: Write denial marker only for underwriting denials
- Recommendation: None; retain supplier-hold regression.
- Also seen in: none

### EB-121 — 14-day fallback is advisory-only (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/credit.ts:231-261; finance-credit.ts:274-306; calibrated-finance.ts:556-564
- Report fix: Schedule 14-day disbursement or publish advisoryOnly:true
- Recommendation: Either wire the fallback disbursement or add explicit advisoryOnly marker in get_credit_status.
- Also seen in: none

### EB-122 — Documented lag can exceed the horizon (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/credit.ts#creditProcessingLagDays:161-175; finance-credit.ts:308-325,350
- Report fix: Publish nextApplicationDay or roll due date into next year
- Recommendation: Add per-rating last-application-day disclosure and cross-year settlement.
- Also seen in: none

### EB-123 — creditProductAvailable not on live government-direct path (Low)
- Status: CONFIRMED-OPEN
- Source: engine/credit.ts:638; tools/registry/machinery.ts:383 in dealerFinancingTerms (report cites dealerFinancingDecision:375)
- Report fix: Call creditProductAvailable in request_credit or document creditDecision as authority
- Recommendation: Call creditProductAvailable before creditDecision and surface its reason.
- Also seen in: none

### EB-124 — Operating-line entity economics not evidenced (Medium)
- Status: NEEDS-VERIFICATION
- Source: no seed-1 lens; README limits artifact to reproducibility
- Report fix: Add entity lens in runner/lifecycle-drivers.ts
- Recommendation: Not a code bug: add and run a fixed-seed interest-cost lens.
- Also seen in: none

### EB-125 — Caller-controlled option expiry and floor (Medium)
- Status: CONFIRMED-OPEN
- Source: advanced-systems.ts:712-717,741-749; options.ts:221-234
- Report fix: Derive expiry from catalog + clock or clamp to max tenor
- Recommendation: Clamp expiry to published tenor and echo caller floor in ignoredArgs.
- Also seen in: none

### EB-126 — Fractional quantity misclassified as harness fault (Medium)
- Status: CONFIRMED-OPEN
- Source: options.ts#requirePositiveQuantity:553-557; registry-types.ts#numberArg:401-408
- Report fix: Require positive safe integer; throw ToolInputError
- Recommendation: Add safe-integer validation with upper bound in requirePositiveQuantity.
- Also seen in: none

### EB-127 — floorPriceCentsPerUnit dead on the position (Low)
- Status: CONFIRMED-OPEN
- Source: options.ts:257-259,525-531
- Report fix: Wire floor into engine payoff or stop storing it
- Recommendation: Remove the field or consume it in a bounded payoff seam.
- Also seen in: none

### EB-128 — Option entity economics not evidenced (Medium)
- Status: NEEDS-VERIFICATION
- Source: no fixed-seed option driver
- Report fix: Add driver/lens publishing net premium/exercise
- Recommendation: Not a code bug: run a fixed-seed option lens.
- Also seen in: none

### EB-129 — Term-loan entity economics not evidenced (Medium)
- Status: NEEDS-VERIFICATION
- Source: no seed-1 term-loan lens
- Report fix: Add term-loan lens with interest cost
- Recommendation: Not a code bug: run a fixed-seed term-loan lens.
- Also seen in: none

### EB-130 — Refinance bypasses duplicate guard and capitalises compounding fee (Low)
- Status: ALREADY-FIXED
- Source: tools/registry/finance.ts:541-586 (-refi guard, unique sequence)
- Report fix: Route through validated helper and reject repeated refinance
- Recommendation: None; retain re-refinance rejection regression.
- Also seen in: none

### EB-131 — Lien sale guard omits enablingTool and falls back to crop key (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/lender.ts#pledgedSaleAllowed:728-741 (no enablingTool); markets-tool-sell-spot.ts:175-180
- Report fix: Add enablingTool:'pay_off_lien' and resolve id from persisted lot
- Recommendation: Add enablingTool to PledgedSaleCheck and pass the persisted lot id at every outlet.
- Also seen in: none

### EB-132 — No receipt-specific observation (Low)
- Status: CONFIRMED-OPEN
- Source: get_lender_status; engine/observe.ts buildObservation
- Report fix: Add receipt observation view after WR-01
- Recommendation: Add a pledged-lot/advance/payoff observation slice.
- Also seen in: none

### EB-133 — CRP enrollment quote uses provisional rate, not calibrated Night rate (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/programs.ts#crpEnrollmentEffects; finance/transfers-night.ts
- Report fix: Source quote from calibrated constant used by Night
- Recommendation: Use one calibrated constant for readout and settlement.
- Also seen in: none

### EB-134 — No FSA-style acreage/deadline gates on CRP enrollment (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/programs.ts (enroll_crp)
- Report fix: Reuse FSA acreage/deadline gate
- Recommendation: Add acreage-report and signup-window gates to enroll_crp.
- Also seen in: none

### EB-135 — Unknown catalog parcel passes CRP eligibility feature gate (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/programs.ts (CRP eligibility)
- Report fix: Require catalog-backed parcel id
- Recommendation: Validate parcel id against catalog in the CRP feature gate.
- Also seen in: none

### EB-136 — CRP read-out conditional and omits once-guard (Low)
- Status: CONFIRMED-OPEN
- Source: get_programs; programs.ts crp_paid marker
- Report fix: Publish once-guard marker and stable readout
- Recommendation: Expose crp_paid:<year> and an unconditional readout.
- Also seen in: none

### EB-137 — No acre-year stacking gate for ecosystem credits (High)
- Status: ALREADY-FIXED
- Source: engine/ecosystem-markets.ts:470-482 (ecosystemStackingConflict live)
- Report fix: Add acre-year conflict check shared by enroll/settle
- Recommendation: None; retain PROGRAM_CONFLICT regression.
- Also seen in: eco-biodiversity EB-01; eco-water-quality EW-01; fsa-arc-plc EB-01/EW-01

### EB-138 — No one-enrollment-per-field/season dedupe (Medium)
- Status: ALREADY-FIXED
- Source: engine/ecosystem-markets.ts:276 (active-duplicate finder)
- Report fix: Add (fieldId, season, practice) dedupe key
- Recommendation: None; retain ALREADY_ENROLLED regression.
- Also seen in: eco-biodiversity EB-02; eco-water-quality EW-02

### EB-139 — Measurement uncertainty default not backed by filed evidence (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/ecosystem-markets.ts evidenceKind soil_test/remote_sensing
- Report fix: Require filed evidence record or document default advisory
- Recommendation: Require createSoilTestRecord for soil_test; label remote_sensing default as advisory.
- Also seen in: eco-biodiversity EB-03

### EB-140 — Season-term enrollment reports catalog permanence (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/ecosystem-markets.ts (term projection)
- Report fix: Project effective term from enrollment record
- Recommendation: Publish enrollment term instead of catalog permanence.
- Also seen in: eco-biodiversity EB-05; eco-carbon-cover EC-03; eco-water-quality EW-04

### EB-141 — Published EQIP rate/lag diverges from calibrated band (High)
- Status: CONFIRMED-OPEN
- Source: engine/programs.ts; finance/transfers-night.ts#grantReceiptsNight
- Report fix: Publish calibrated band/lag and source both from one constant
- Recommendation: Readout and Night settlement must share one calibrated constant.
- Also seen in: fsa-arc-plc EQ-01/EQ-02

### EB-142 — Practice cost is caller-declared (High)
- Status: CONFIRMED-OPEN
- Source: engine/programs.ts#evaluateExtendedProgram
- Report fix: Derive practice cost from catalog definition or filed invoices
- Recommendation: Reject caller cost; compute from catalog/filed state.
- Also seen in: fsa-arc-plc EQ-01/EQ-02 (cost half)

### EB-143 — Preapproval/conservation are caller booleans with no persisted record (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/programs.ts#evaluateExtendedProgram
- Report fix: Require a state-bound preapproval record
- Recommendation: Add a persisted preapproval artifact and derive flags from it.
- Also seen in: none

### EB-144 — `apply_grant` is a second ungated disaster-aid authority (High)
- Status: ALREADY-FIXED
- Source: tools/registry/programs.ts:327-340 (event-linked claim required for feed/grazing)
- Report fix: Route apply_grant through claim gates and dedupe
- Recommendation: None; retain ungated-grant rejection regression.
- Also seen in: feed-disaster-aid FD-01; grazing-disaster-aid GD-01

### EB-145 — Self-attested loss and misreported status readout (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/disaster-aid.ts; tools/registry/programs.ts status
- Report fix: Derive status readout from filed claims/documents
- Recommendation: Compute eligible events/pool from filed state.
- Also seen in: none

### EB-146 — No double-recovery cap against feed aid or insurance (Medium)
- Status: CONFIRMED-OPEN
- Source: engine/disaster-aid.ts; insurance indemnity paths
- Report fix: Add per-event/field/year shared recovery cap
- Recommendation: Add a shared cap keyed by event/field/year across aid and indemnity.
- Also seen in: none

### EB-147 — Observation bare-counter recordsComplete contradicts sale gate (High)
- Status: ALREADY-FIXED
- Source: observe-views.ts#salesView:675-692 (now calls certificationRecordsComplete)
- Report fix: Call certificationRecordsComplete in salesView
- Recommendation: None; retain counter-vs-evidence regression.
- Also seen in: grass-fed CER-01; local-csa CER-01; organic CER-01; organic-transitional CER-01; pollinator-friendly CER-01; welfare-certified CER-01

### EB-148 — Advertised flat premium prorated by enrolled acres/sale units (Medium)
- Status: CONFIRMED-OPEN
- Source: certifications.ts#certificationPremiumPct:258-263
- Report fix: Publish enrolledAcres/saleUnits/prorationBasis in every sale result
- Recommendation: EXPLICIT DOC-ONLY: add basis fields to CertificationSaleOutcome consumers; or pay flat rate.
- Also seen in: grass-fed CER-02; local-csa CER-02; organic CER-02; organic-transitional CER-02; pollinator-friendly CER-02; welfare-certified CER-02

### EB-149 — Evidence-free record call increments counter and returns OK (Medium)
- Status: CONFIRMED-OPEN
- Source: certifications.ts#recordCertificationPractice:737-772; certification.ts:254-263
- Report fix: Return VALIDATION_ERROR when evidence absent or stop incrementing
- Recommendation: Require fieldId/herdId/kind/day/yearIndex before incrementing recordCount.
- Also seen in: grass-fed CER-05; local-csa CER-05; organic CER-05; organic-transitional CER-05; pollinator-friendly CER-05; welfare-certified CER-05

### EB-150 — Engine header comment says certifications never block a sale (Low)
- Status: CONFIRMED-OPEN
- Source: certifications.ts:5-9; #resolveCertificationSale:1006-1029
- Report fix: Reword header to say premium withheld and fraud priced
- Recommendation: DOC-ONLY: reword the header comment.
- Also seen in: grass-fed CER-03; local-csa CER-03; organic CER-03; organic-transitional CER-03; pollinator-friendly CER-03; welfare-certified CER-03

### EB-151 — Premium unreachable in 365-day run despite in-year premise (High)
- Status: CONFIRMED-OPEN
- Source: certifications.json transition_years (grass-fed:80-97, welfare:62-79); certifications.ts:175-181
- Report fix: Set transition_years:0 or label premium carryover-only
- Recommendation: Set transition_years to 0 for in-year programs, or label as carryover-only in get_certifications.
- Also seen in: grass-fed CER-11; welfare-certified CER-09

### EB-152 — local_csa outlet resolver receives boolean instead of catalog id (Low)
- Status: CONFIRMED-OPEN
- Source: market-channels.ts:916-926; certifications.ts:894-895,#certificationOutletMatches:433-440
- Report fix: Pass outletCertification string to resolveCertificationSale
- Recommendation: Pass channel.requires_certification as the outletCertification string.
- Also seen in: none

### EB-153 — Pollinator enrolment gate reads crop presence, not practice (Medium)
- Status: CONFIRMED-OPEN
- Source: certifications.ts#certificationPracticeReady:355-371
- Report fix: Extend with state-derived low-drift/habitat predicate
- Recommendation: Check persisted spray tickets or habitat work records in the pollinator branch.
- Also seen in: none

### EB-154 — Record corroboration is day-agnostic for field work (Medium)
- Status: CONFIRMED-OPEN
- Source: certifications.ts#certificationEvidenceCorroborated:388-425
- Report fix: Require same day and yearIndex for field history and orders
- Recommendation: Add day/year equality checks in the corroboration function.
- Also seen in: none

### EB-155 — Enrolment success payload omits record obligation (Low)
- Status: CONFIRMED-OPEN
- Source: tools/registry/certification.ts#apply_certification:192-204
- Report fix: Add annualRecordRequirement and expectedRecords to payload
- Recommendation: Include both fields from the definition/application in the success data.
- Also seen in: none

### EB-156 — Overdraft distress fee compounds nightly (High)
- Status: ALREADY-FIXED
- Source: engine/credit.ts#OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX:434; #applyOverdraftDistress:581
- Report fix: Guard with state-bound once-per-episode marker
- Recommendation: None; retain once-per-year fee regression.
- Also seen in: collateral-lien-rating-solvency CLN-01; crop-insurance-evidence-indemnity CLN-01; futures-margin-night-call-solvency CLN-01; manure-digester-power-nutrient CLN-01; soil-test-nitrate-credit-recommendation CLN-01; storage-drying-sale-grade-single-gate CLN-01

### EB-157 — Advertised NAV delta does not match computeNav (Medium)
- Status: NEEDS-VERIFICATION
- Source: engine/scoring.ts#computeNav (delta basis not concretely cited)
- Report fix: Compute advertised delta from computeNav before/after settlement
- Recommendation: Verify which seam publishes the delta and recompute from computeNav.
- Also seen in: crop-insurance SM-03; futures-margin SM-03; manure-digester SM-03; soil-test SM-03; storage-drying SM-03
