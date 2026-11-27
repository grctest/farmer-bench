# Compliance and trade integrity

Filings, certifications, labels, food-safety tests, chain audits, and verification checks keep sales defensible.

Compliance is a real cost and a real failure mode: missed filings, label violations, and residue failures block sales. See [[events-markets#Markets and prices]] for where goods are sold.

## Compliance filings

Filing deadlines, penalties, and annual nutrient reporting are tracked explicitly.

[[src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS]] lists obligations and [[src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling]] decides status. [[src/farmbench/engine/compliance.ts#sweepComplianceFilings]] applies penalties nightly, and [[src/farmbench/engine/compliance-system.ts#compliancePenaltyCents]] prices misses. [[src/farmbench/engine/compliance.ts#auditComplianceFilings]] runs the annual audit and [[src/farmbench/engine/compliance.ts#recordViolation]] records the underlying breach. Deadline tracking uses [[src/farmbench/engine/compliance.ts#FILING_AUDIT_DAY]] and [[src/farmbench/engine/compliance.ts#filingPenaltyCents]]; manure-plan deadlines are caught by [[src/farmbench/engine/compliance.ts#sweepMmpDeadlines]] with [[src/farmbench/engine/compliance.ts#MMP_LATE_PENALTY_PCT]] and [[src/farmbench/engine/compliance.ts#MMP_LATE_PENALTY_CAP_CENTS]], and construction reviews by [[src/farmbench/engine/compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD]] and [[src/farmbench/engine/compliance.ts#recordConstructionReview]]. Fees, anniversary-month deadlines, 4-year P-Index/soil-test updates and 5-year retention come from [[environmental-systems#Environmental systems#Manure management]]; synthetic-NMP enforcement remains explicitly disabled.

## Certifications

Certification applications, practice records, audits, premiums, and suspension follow a lifecycle.

[[src/farmbench/engine/certifications.ts#certificationStatus]] reports standing and [[src/farmbench/engine/certifications.ts#createCertificationApplication]] starts one. [[src/farmbench/engine/certifications.ts#recordCertificationPractice]] logs evidence, [[src/farmbench/engine/certifications.ts#certificationAuditFires]] runs audits, and [[src/farmbench/engine/certifications.ts#suspendCertification]] penalizes failures. [[src/farmbench/engine/certifications.ts#certificationDaysRemaining]] counts the transition to certified status, [[src/farmbench/engine/certifications.ts#certificationCoversCrop]] bounds a definition to its crops, and [[src/farmbench/engine/certifications.ts#certificationPremiumPct]] is the best active rate; [[src/farmbench/engine/certifications.ts#resolveCertificationSale]] pays it only when [[src/farmbench/engine/certifications.ts#certificationRecordsComplete]] passes the audit.

## Documents and label constraints

Documents carry rules, and label gates reject unsafe or non-compliant applications.

[[src/farmbench/catalog/documents.ts#getDocument]] resolves reference documents and [[src/farmbench/catalog/documents.ts#countDocumentWords]] enforces bounds. [[src/farmbench/engine/application-constraints.ts]] evaluates labels, and [[src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness]] scores spray records against stop rules.

## Application label checks

Product labels are enforced as data: rate, crop stage, buffer, pollinator, re-entry, and resistance rules decide whether an application is legal.

[[src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS]] holds the engine-side label table and [[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]] is the single gate, returning reasons such as [[src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE]]; the catalog rate note is descriptive only, and the table is an engine authority that is not itself an agent-facing tool. Crop and stage checks use [[src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER]] and [[src/farmbench/engine/application-constraints.ts#stageAllowed]], drift uses [[src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH]] and [[src/farmbench/engine/application-constraints.ts#bufferMet]], and re-entry uses [[src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours]] with [[src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES]]. [[src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray]] and [[src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP]] apply herbicide resistance penalties, and [[src/farmbench/engine/application-constraints.ts#weedToolDecision]] prices mechanical weed control from [[src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS]]. Spray tickets add contract terms: [[src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields]] reads the specified fields, [[src/farmbench/engine/spray-ticket-terms.ts#scoreSprayTicketInstruction]] grades instruction quality, and [[src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm]] plus [[src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach]] charge drift and stop-rule breaches from [[src/farmbench/engine/spray-ticket-terms.ts#SPRAY_TICKET_PRECISION_FIELDS]].

## Food safety

Residue tests, withdrawal periods, and lot traceability gate animal and crop sales.

[[src/farmbench/engine/food-safety.ts#residueTestRequired]] selects tested products and [[src/farmbench/engine/food-safety.ts#residueTestOutcome]] decides pass or fine. [[src/farmbench/engine/food-safety.ts#herdWithdrawalActive]] blocks treated animals, and [[src/farmbench/engine/food-safety.ts#traceabilityComplete]] checks lot lineage. [[src/farmbench/engine/food-safety.ts#matchingWithdrawalActive]] extends withdrawal to a matching-species herd, [[src/farmbench/engine/food-safety.ts#traceabilityLotId]] builds lot identity, and a failed test carries [[src/farmbench/engine/food-safety.ts#RESIDUE_TEST_FINE_CENTS]]. [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]] extends withdrawal to extracted honey: lots stamped via [[src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick]] are rejected at sale until [[src/farmbench/engine/food-safety.ts#lotHoldActive]] clears.

## Chain audit and verification

Lifecycle-chain audits and spot verification checks produce evidence instead of silent assumptions.

[[src/farmbench/engine/chain-audit.ts#chainAuditReport]] summarizes chain evidence and [[src/farmbench/engine/chain-audit.ts#recordChainAudit]] stores rows. [[src/farmbench/engine/verification.ts#evaluateVerificationCheck]] evaluates inspections against [[src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS]]. [[src/farmbench/engine/lifecycle-chains.ts#allDuties]] enumerates lifecycle duties and [[src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes]] sums their operator minutes. Verification is standing-neutral on the pass side: [[src/farmbench/engine/verification.ts#verificationFieldsFor]] derives checks, issues, missing records, rework hours and `auditReady` from persisted outcomes, [[src/farmbench/engine/operations-log.ts#operationsLogCoverage]] and the chain audit — it reads no community or reputation state and performs no pass-side standing move. The only standing-adjacent effect is the bounded clean-audit credit [[src/farmbench/engine/verification.ts#cleanAuditCreditCents]], which pays [[src/farmbench/engine/verification.ts#CLEAN_AUDIT_CREDIT_CENTS]] only when every evidence gate is clean.

## Specialty contracts and identity preservation

Identity-preserved and malting programmes pay for documentation and discipline, with downgrades and licence fines when the specification is missed.

[[src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents]] adds a per-bushel premium for a conforming lot but falls back to [[src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents]] at the [[src/farmbench/engine/specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU]] discount; [[src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade]] relabels a failed lot and [[src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents]] pays contract price only on spec. [[src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet]] enforces the [[src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT]] refuge share, [[src/farmbench/engine/specialty-contracts.ts#cleanoutHoursRequired]] books cleanout time, and [[src/farmbench/engine/specialty-contracts.ts#stewardshipAudit]] blocks saved trait seed.

## Employment compliance and PPE

Employment filings and protective equipment are priced farm-work obligations.

[[src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS]] publishes minimum-wage and guest-worker deadlines with daily penalties. Everyone is assumed of full working age, so there are no child-labour duties. [[src/farmbench/engine/labour-compliance.ts#fileLabourFiling]] records a filing and prices lateness immediately; [[src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight]] charges a bounded once-per-year follow-up on late records. [[src/farmbench/engine/labour-compliance.ts#buyPPE]] stocks protective equipment; [[src/farmbench/engine/labour-compliance.ts#ppeHazardFactor]] scales down both worker and owner injury rolls, so bought PPE measurably changes Night injury outcomes. Tools `file_labour_compliance`, `buy_ppe` and `get_labour_compliance_status` expose the seam. Household and life-simulation mechanics remain out of scope.

## Records and logbooks

An optional operations log records what operators actually filed, letting inspections sample agent evidence instead of a background compliance flag.

[[src/farmbench/engine/operations-log.ts#fileOperationsLog]] appends a bounded, dated entry with actor, action, target and a note; [[src/farmbench/engine/operations-log.ts#MAX_OPERATIONS_LOG_ENTRIES]] caps retention, and [[src/farmbench/engine/commands.ts#executeCommand]] emits a non-agent entry for every executed command. [[src/farmbench/engine/operations-log.ts#recordsDue]] finds completed recordable field work with no matching entry, [[src/farmbench/engine/operations-log.ts#operationsLogCoverage]] scores completeness, and [[src/farmbench/engine/operations-log.ts#operationsLogAlerts]] surfaces gaps in [[src/farmbench/engine/observe.ts#buildObservation]]. [[src/farmbench/engine/verification.ts#evaluateVerificationCheck]] accepts an optional `loggedActions` list so a missing check record becomes a priced finding. `file_log_entry` and `get_records_status` expose the seam; [[src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState]] validates it.

## Sprayer hygiene and changeover

An optional per-machine seam tracks cross-load residue, priced cleanout, rinsate disposal, pollinator notices and pesticide storage without touching the label engine.

[[src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE]] maps the four crop-protection products to mode-of-action classes; [[src/farmbench/engine/sprayer-hygiene.ts#changeoverReason]] returns `UNCLEANED_CHANGEOVER` for an incompatible registered load, which the spray work-order gate in [[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]] enforces unless the agent accepts the risk with an override. [[src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer]] charges labour, water and disposal; [[src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate]] offers a legal paid path and a cheaper illegal path with a seeded detection roll; [[src/farmbench/engine/sprayer-hygiene.ts#recordContamination]] caps the efficacy debit applied through [[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]]. [[src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators]] and [[src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor]] cover notices and expiry, and [[src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState]] validates the seam. The `manage_sprayer` tool dispatches register, clean, rinsate, notify, inventory and status.

[[src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries]] is that single `manage_sprayer` tool exposing the seam above: `register` binds a machine through [[src/farmbench/engine/sprayer-hygiene.ts#registerSprayer]], `clean` prices a cleanout via [[src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer]], `rinsate` disposes legally or at detection risk via [[src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate]], `notify` issues a beekeeper notice via [[src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators]], `inventory` records stock with a default 365-day shelf life via [[src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide]], and `status` reports residues, cleanout days, rinsate/notice counts and per-field [[src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor]] plus [[src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor]] values. Every failure with `NOT_FOUND` carries `enablingTool: 'manage_sprayer register'` so an agent registers a machine before cleaning or disposing. The tool reads the same [[src/farmbench/engine/sprayer-hygiene.ts#hygieneFor]] seam the invariant validates and never touches the label engine in [[src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS]].
