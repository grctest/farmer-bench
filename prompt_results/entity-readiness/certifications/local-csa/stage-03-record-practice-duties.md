# Stage 3 - Record and practice duties

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. Verdict: **Partial**.

## Question

Do records survive audit through `certificationRecordsComplete`, and does a missing record produce a specific, non-destructive consequence with an actionable next tool?

## Evidence matrix

| # | Claim | Evidence class | Exact symbol | Result |
|---|---|---|---|---|
| 3.1 | A record needs dated field/herd evidence; bare counters are refused | source-verified | `src/farmbench/engine/certifications.ts#certificationRecordHasEvidence`; `log_certification_record` handler (`VALIDATION_ERROR` when no fieldId/herdId/kind) | holds |
| 3.2 | Evidence must be corroborated by completed farm work on or before the declared day | source-verified | `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` | holds (field history, completed order `dueDay`/`dueYearIndex`, herd procedures) |
| 3.3 | A filed record is persisted on the application and validated by the invariant hub | source-verified | `recordCertificationPractice`; `extendedSystems.certifications.applications[].records`; `assertCertifications` | holds (bounded at 2,000) |
| 3.4 | Completeness requires the certified status, a positive annual requirement and at least `annual` shape-valid records in **every** year from enrolment through the current year | source-verified | `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | holds (1 record/year for `local_csa`) |
| 3.5 | The published expected-record count agrees with the enforced completeness rule | source-verified | `certificationExpectedRecords` vs `certificationRecordsComplete` | **does not** at the year boundary (LCSA-07) |
| 3.6 | Records must be unique or program-relevant | source-verified | `certificationRecordsComplete` filter (shape only) | **no** - duplicates and unrelated field work count (LCSA-05) |
| 3.7 | The seeded Night audit runs on incomplete records, suspends a caught application, records a violation and posts the fraud fine | source-verified | `auditCertificationsNight`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`; `suspendCertification`; `settleCertificationFraudFines` | holds |
| 3.8 | A missed draw is recorded as a skip, not a pass | source-verified | `skippedAuditApplicationIds`, `cert_audit_skipped:<id>:<year>:<day>` marker; `lastAuditPassed: false` | holds for the Night path |
| 3.9 | A suspension is announced to the agent and is recoverable in-run | source-verified | suspension writes no notice/alert; `reinstate_certification` is the paid cure | **partial** (LCSA-02) |
| 3.10 | Records survive recovery | source-verified | `reinstateCertification` rebuilds the application from named fields | **no** - `records` is dropped while `recordCount` is kept (LCSA-01) |

## Full trace

- **Public tool/action.** `log_certification_record` (`certificationToolEntries`, order 76, phase `M/A/E`); recovery `reinstate_certification` (`complianceToolEntries`, order 77.5).
- **Schema.** `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` 1..365, `yearIndex`/`year_index` ≥ 0. No `required` block; the handler enforces the evidence combination (LCSA-11).
- **Registration and availability predicate.** No `available` gate or prerequisite domain; callable in `M/A/E` from the opening farm.
- **Handler.** Resolves aliases; defaults `day`/`yearIndex` to the clock; builds `CertificationRecord` only when field/herd and kind are present; checks the field/herd exists; calls `certificationEvidenceCorroborated`; then `recordCertificationPractice`; returns `recordCount`, `recordsComplete` and `evidenceFiled`.
- **Engine mutation.** `recordCertificationPractice` increments `recordCount` and appends the record to `application.records` (no dedupe, no coverage check). On the Night path `auditCertificationsNight` sets `lastAuditYearIndex`, `lastAuditPassed: false`, appends `certification_audited:<id>:<year>` (or `cert_audit_skipped:<id>:<year>:<day>`), calls `suspendCertification` (365-day suspension) and `recordViolation({kind: 'certification_fraud'})`, then `settleCertificationFraudFines` posts 50,000c per catch to `fines` against `cash`/`accounts_payable`.
- **Scheduler/Night caller.** `settlementSweepsNight` → `auditCertificationsNight` whenever `extendedSystems.certifications.applications.length > 0`; definitions arrive through `src/farmbench/engine/systems.ts#catalogSystemOptions` → `FinanceNightContext.certificationDefinitions`.
- **Persisted state and invariants.** Application records and audit stamps in `FarmState.extendedSystems.certifications`; markers in `programsState.applications` (unique strings enforced by `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`).
- **Observation/alert.** `salesView.credentials.certifications[]` publishes `recordCount`, `expectedRecords`, `recordsComplete` and `enablingTool`; deadlines include a reinstatement row when suspended (LCSA-02/LCSA-10).
- **Ledger/NAV settlement.** Fraud fine posts to `fines`/`cash`/`accounts_payable`; suspension flips `certificationNavCents` from `+fee` to `-fee` (LCSA-04); the paid reinstatement debits `marketing` for the full fee again.

## Findings

- **LCSA-01 (High).** `reinstateCertification` drops `records`.
- **LCSA-02 (Medium).** A Night-audit suspension is not announced, and status surfaces point at `log_certification_record` instead of `reinstate_certification`.
- **LCSA-05 (Medium).** Duplicate or unrelated records satisfy the annual duty.
- **LCSA-07 (Medium).** `certificationExpectedRecords` under-counts at the year boundary.
- **LCSA-13 (Low).** `recordCount` semantics and invariant reconciliation.
