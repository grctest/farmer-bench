# Verification - organic certification

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, `src/farmbench/catalog/data/certifications/certifications.json`):

- Catalog row: 3-year transition, 18% premium, 3,000c/acre, 1 record, 25% audit, 15 crops.
- Exported pipeline: `certificationStatus` (69), `certificationStatusFromState` (104), `certificationDaysRemaining` (133), `certificationDaysUntilReinstatement` (148), `certificationsWithTransitional` (164), `certificationUnreachableThisRun` (176), `certificationCoversCrop` (184), `activeCertifications` (194), `certificationPremiumPct` (223), `certificationExpectedRecords` (269), `certificationRecordHasEvidence` (287), `certificationPracticeReady` (376), `certificationEvidenceCorroborated` (462), `certificationOutletMatches` (512), `certificationRecordsComplete` (522), `certificationAuditFires` (556), `certificationNightAuditKey` (578), `auditCertificationsNight` (674), `createCertificationApplication` (778), `recordCertificationPractice` (818), `suspendCertification` (856), `certificationReinstatementFeeCents` (881), `reinstateCertification` (900), `resolveCertificationSale` (965).
- `resolveCertificationSale` filters active applications by crop coverage and outlet match, prorates the premium by enrolled acres vs sale units, and withholds for incomplete records.

## Not verified

- Any runtime outcome or profitability (no probe). The 3-year transition makes the full premium unreachable in one 365-day run by design; transitional organic is the reachable entry point.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
