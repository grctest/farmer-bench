# Stage 3 - Record and practice duties

**Verdict: Partial.** Dated records persist on the application, are consumed by the sale gate and the Night audit, and a missing record has a specific, non-destructive consequence (premium withheld with a reason and an enabling tool, plus seeded audit risk). The duty is weak at the edges: the writer neither dedupes nor caps before the 2,000-record invariant, one documented corroboration route can never match, and the habitat/spray practice itself is checked only at enrolment, not as an annual duty.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. `annual_record_requirement` for pollinator is 1.

## Evidence matrix

| Gate | Reality | Evidence | Class |
|---|---|---|---|
| Exposed | `log_certification_record` at order 76, phase `M/A/E`, schema admits application id, field/herd id, kind, day, year index with snake/camel aliases. | `src/farmbench/tools/registry/certification.ts:255-281` | source-verified |
| Reachable | No availability predicate; any application id can be targeted (even suspended). | `src/farmbench/tools/registry/certification.ts:283-346` | source-verified |
| Executed - validation | Refuses without field/herd + kind; refuses unknown field/herd; refuses uncorroborated evidence; returns `UNKNOWN_CERTIFICATION` for an unknown application. | `src/farmbench/tools/registry/certification.ts:300-346,380-386` | source-verified |
| Executed - mutation | `recordCertificationPractice` increments `recordCount` and appends the evidence record. | `src/farmbench/engine/certifications.ts:891-926` | source-verified |
| Effective - persisted | Records live in `application.records[]`; completeness filters by `certificationRecordHasEvidence` and requires `annual_record_requirement` records in every year from `startedAt.yearIndex` through the current year, only while certified. | `src/farmbench/engine/certifications.ts:594-625` | source-verified |
| Effective - sale gate | `resolveCertificationSale` recomputes the premium with `requireRecords: true`; incomplete records yield 0% and a withheld reason. | `src/farmbench/engine/certifications.ts:1132-1150,1181-1204` | source-verified |
| Effective - audit | Night audit (`auditCertificationsNight`) and sale audit suspend caught incomplete claims, record a violation and post a 50,000-cent fine. | `src/farmbench/engine/certifications.ts:748-849,1154-1180`; `src/farmbench/engine/compliance.ts:812-838` | source-verified |
| Observable | `get_certifications` publishes recordCount, expectedRecords, recordsComplete, audit history; the sales slice publishes the same compactly. | `src/farmbench/tools/registry/certification.ts:443-497`; `src/farmbench/engine/observe-views.ts:1622-1659` | source-verified |
| Recoverable | Missing records are cured by filing a corroborated record; a suspension is cured by `reinstate_certification`. | `src/farmbench/tools/registry/certification.ts:255-389`; `src/farmbench/tools/registry/compliance.ts:1039-1189` | source-verified |
| Bounded | Invariant rejects `records.length > 2000`; the writer has no own cap and no duplicate check. | `src/farmbench/engine/state/invariants-extra.ts:930-951`; `src/farmbench/engine/certifications.ts:891-926` | source-verified |

## Trace

| Element | Value |
|---|---|
| Public tool/action | `log_certification_record`. |
| Exact schema | `applicationId`/`application_id`/`id`; `fieldId`/`field_id`; `herdId`/`herd_id`; `kind`/`recordKind`/`record_kind`; `day` integer 1..365; `yearIndex`/`year_index` integer >= 0. |
| Registration / availability | `certificationToolEntries[1]`, order 76, phase `M/A/E`. |
| Handler | `invoke` in `src/farmbench/tools/registry/certification.ts:283-387`. |
| Supporting engine | `certificationEvidenceCorroborated` (`certifications.ts:533-575`), `recordCertificationPractice` (`891-926`), `certificationRecordsComplete` (`594-625`). |
| Scheduler / Night caller | `settlementSweepsNight` -> `auditCertificationsNight` (`src/farmbench/engine/finance/lending-night.ts:132-144`); `compile_audit_packet` (`src/farmbench/tools/registry/labor.ts:1863-1934`); `assign_task records_filing` calls the writer with no evidence (`src/farmbench/tools/registry/labor.ts:1431-1462`). |
| Persisted state | `CertificationApplicationState.records[]`, `recordCount`, `lastAuditYearIndex`, `lastAuditPassed`, suspension bounds; audit markers in `programsState.applications`. |
| Invariants | `assertCertifications` (`invariants-extra.ts:899-955`); `assertStateInvariants` is called at Night close and snapshot reads (`src/farmbench/engine/state/invariants.ts:209`). |
| Observation / alert | `get_certifications`; credentials slice; `CERTIFICATION_PREMIUM_WITHHELD` notice on sale; `certification_audited:`/`cert_audit_skipped:` markers. |
| Ledger / NAV | Fraud fine `fines` debit with `cash`/`accounts_payable` credit (`certifications.ts:666-730`); suspension flips `certificationNavCents` from +fee to -fee (`scoring.ts:861-870`). |
| Source symbols | `log_certification_record`, `recordCertificationPractice`, `certificationEvidenceCorroborated`, `certificationRecordsComplete`, `certificationExpectedRecords`, `auditCertificationsNight`. |
| Evidence class | source-verified; committed test evidence cited below; runtime behavior **not re-probed**. |

## Findings

- **PF-N2 (Medium)** - `certificationEvidenceCorroborated`'s field-history branch reads `(entry as {day?: number}).day`, but `FieldHistoryEntry` has only `cropId`, `yearIndex` and optional `yieldPerAcre`, so the branch can never match. The committed test `tests/unit/admin-fixes-certification.test.ts:152-178` asserts that a history entry with no day corroborates day 1 - a committed-artifact contradiction with current source. The record `kind` is also never matched to the work-order operation.
- **PF-N9 (Medium)** - the writer appends duplicate evidence unboundedly (`recordCertificationPractice` has no dedupe and no cap); once 2,000 records exist the *invariant* throws at the next Night close, turning a legal tool into a harness fault. `assign_task records_filing` also increments `recordCount` with no record at all (`labor.ts:1450`), and the invariant does not reconcile `recordCount` with `records.length`.
- **PF-N7 (Medium)** - the habitat/low-drift predicate is evaluated only at enrolment. `certificationRecordsComplete` counts any evidenced record regardless of `kind`, so a certified pollinator claim is never re-checked for habitat or low-drift practice in later years.
- **PF-N12 (Low)** - `certificationExpectedRecords` counts completed 365-day periods (`max(1, certifiedYears+1) * annual`) while completeness demands one record per calendar year since enrolment. Enrolled on day 200, at year 1 day 1 the tool reports 1 expected record but completeness needs 2.
- **PF-N13 (Low)** - `lastAuditPassed` can never become true from an audit: complete records skip the audit entirely, and an incomplete claim is always stamped `false` (`certifications.ts:791-813`); only paid reinstatement writes `true` (`1007`).
