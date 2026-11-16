# Compliance and trade integrity

Filings, certifications, labels, food-safety tests, chain audits, and verification checks keep sales defensible.

Compliance is a real cost and a real failure mode: missed filings, label violations, and residue failures block sales. See [[events-markets#Markets and prices]] for where goods are sold.

## Compliance filings

Filing deadlines, penalties, and annual nutrient reporting are tracked explicitly.

[[src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS]] lists obligations and [[src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling]] decides status. [[src/farmbench/engine/compliance.ts#sweepComplianceFilings]] applies penalties nightly, and [[src/farmbench/engine/compliance-system.ts#compliancePenaltyCents]] prices misses.

## Certifications

Certification applications, practice records, audits, premiums, and suspension follow a lifecycle.

[[src/farmbench/engine/certifications.ts#certificationStatus]] reports standing and [[src/farmbench/engine/certifications.ts#createCertificationApplication]] starts one. [[src/farmbench/engine/certifications.ts#recordCertificationPractice]] logs evidence, [[src/farmbench/engine/certifications.ts#certificationAuditFires]] runs audits, and [[src/farmbench/engine/certifications.ts#suspendCertification]] penalizes failures.

## Documents and label constraints

Documents carry rules, and label gates reject unsafe or non-compliant applications.

[[src/farmbench/catalog/documents.ts#getDocument]] resolves reference documents and [[src/farmbench/catalog/documents.ts#countDocumentWords]] enforces bounds. [[src/farmbench/engine/application-constraints.ts]] evaluates labels, and [[src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness]] scores spray records against stop rules.

## Food safety

Residue tests, withdrawal periods, and lot traceability gate animal and crop sales.

[[src/farmbench/engine/food-safety.ts#residueTestRequired]] selects tested products and [[src/farmbench/engine/food-safety.ts#residueTestOutcome]] decides pass or fine. [[src/farmbench/engine/food-safety.ts#herdWithdrawalActive]] blocks treated animals, and [[src/farmbench/engine/food-safety.ts#traceabilityComplete]] checks lot lineage.

## Chain audit and verification

Lifecycle-chain audits and spot verification checks produce evidence instead of silent assumptions.

[[src/farmbench/engine/chain-audit.ts#chainAuditReport]] summarizes chain evidence and [[src/farmbench/engine/chain-audit.ts#recordChainAudit]] stores rows. [[src/farmbench/engine/verification.ts#evaluateVerificationCheck]] evaluates inspections against [[src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS]].
