# Stage 3 - Record and practice duties

**Verdict: Partially functional.** Records are persisted, bounded and audited, and a missing record has a specific, non-destructive sale consequence plus a live Night audit. But the audit is practice-blind (`GFA-03`), the field-history evidence branch is dead and the work-order branch compares a due day rather than the completion day (`GFA-06`), and the new-year record requirement has no grace or alert and can suspend a previously compliant claim on day 1 of a new year (`GFA-04`).

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks plus a year-2 boundary pass.

## What the design intends

`lat.md/compliance-trade.md` (Certifications): `recordCertificationPractice` logs evidence, `certificationAuditFires` runs audits, `suspendCertification` penalizes failures, and `resolveCertificationSale` pays only when `certificationRecordsComplete` passes the audit. `lat.md/environmental-systems.md` (Fail-closed gates): enrollment rejects missing practice evidence, `certificationEvidenceCorroborated` refuses a dated record unless the underlying field or herd work is complete, and `auditCertificationsNight` records a skipped draw rather than a false pass. The prompt requires pasture and grazing records to persist for audit, a missing record to produce a specific non-destructive consequence with an actionable next tool.

## Trace

1. **Public tool and schema.** `log_certification_record` (`src/farmbench/tools/registry/certification.ts` lines 255-389), order 76, `certification` domain, phase `M/A/E`. Schema declares `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` (1..365), `yearIndex`/`year_index` (>= 0).
2. **Handler evidence gate.** The handler builds `CertificationRecord` only when a field or herd id and a kind are present, else `VALIDATION_ERROR` (this is the CER-05 remediation: bare counters no longer count). It rejects ids that do not exist on the farm and rejects evidence failing `#certificationEvidenceCorroborated`, then calls `#recordCertificationPractice`, which increments `recordCount` and appends the dated record.
3. **Corroboration.** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (lines 533-575) requires `#certificationRecordHasEvidence`, rejects future dates, matches a herd procedure by exact `yearIndex`/`day`, and for field evidence either a `fieldHistory` entry with a matching year and `day` or a completed work order whose `dueDay`/`dueYearIndex` equal the record's day/year. `FieldHistoryEntry` (`src/farmbench/engine/state/field-state.ts` lines 433-437) carries only `cropId`, `yearIndex` and optional `yieldPerAcre` - no `day` - so the cast `(entry as { day?: number }).day` can never match. The work-order branch matches the order's **due** day, not its completion day.
4. **Completeness.** `#certificationRecordsComplete` (lines 594-625) returns false unless the derived status is `certified`, `annual_record_requirement` is a positive safe integer, at least one evidenced record exists, and for **every calendar year** from `startedAt.yearIndex` through `clock.yearIndex` there are at least `annual` evidenced records. `grass_fed` has `annual_record_requirement: 1`.
5. **Expected records readout.** `#certificationExpectedRecords` (lines 337-352) instead counts completed **anniversary** years: `max(1, floor((clockOrdinal - startOrdinal)/365) - transition_years + 1) * annual`. On year 1 day 1 (after a record in year 0) it still reports 1 while `#certificationRecordsComplete` already requires 2 (year 0 and year 1).
6. **Night audit.** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (lines 132-144) calls `#auditCertificationsNight` whenever applications exist, with the catalog definitions from `FinanceNightContext.certificationDefinitions` (wired from `catalog.certifications.certifications` in `src/farmbench/engine/systems.ts` line 112 and `finance-system.ts`). The audit iterates active (derived-certified) claims with incomplete records, writes a per-application per-year marker `certification_audited:<id>:<year>` in `programsState.applications` (so it draws at most once per year), draws through `#certificationAuditFires`, suspends on a hit, records a `certification_fraud` violation and posts the 50,000-cent fine (cash first, remainder to `accounts_payable`). A miss is recorded as `cert_audit_skipped:<id>:<year>:<day>` and `lastAuditPassed: false`.
7. **Sale audit.** `resolveCertificationSale` runs the same seeded draw on every sale for every active covering claim with incomplete records (no yearly marker), zeroes the premium if any draw hits, suspends, fines and emits a `CERTIFICATION_PREMIUM_WITHHELD` notice.
8. **Observation and recovery.** `get_certifications` reports `recordCount`, `expectedRecords`, `recordsComplete`, `lastAudit*`, `lastAuditSkipped`, a 365-day `auditSchedule` and `enablingTool: log_certification_record` when records are incomplete; `grassFedCertificationView` publishes the dated record slice and a `notModelled` note that a grazing move alone does not corroborate a record. `reinstate_certification` (`src/farmbench/tools/registry/compliance.ts` lines 1039-1190) lifts a suspension for a per-acre fee.
9. **Persistence.** Records live in the application object in `extendedSystems.certifications` and survive snapshots; `assertCertifications` caps them at 2,000 and validates each one.

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| Evidence-free record call rejected | handler lines 300-320 | source-verified | pass |
| Records must reference existing farm entities | handler lines 321-335 | source-verified | pass |
| Records corroborated by completed work, no future dating | `#certificationEvidenceCorroborated` | source-verified | partial (GFA-06) |
| Missing record withholds premium non-destructively | stage 4 trace; `CERTIFICATION_PREMIUM_WITHHELD` | source-verified | pass |
| Missing record has a specific next tool | `get_certifications.enablingTool`, sales view | source-verified | partial (GFA-12) |
| Night audit is live and seeded | `lending-night.ts#settlementSweepsNight`; `#auditCertificationsNight` | source-verified | pass |
| Audit checks grass-fed practice | `#certificationRecordsComplete` | source-verified | fail (GFA-03) |
| Record requirement is per calendar year with a fair deadline | `#certificationRecordsComplete` | source-verified | fail (GFA-04) |
| Expected-record readout agrees with the completeness rule | `#certificationExpectedRecords` | source-verified | fail (GFA-04) |

## Findings

- **GFA-03 (High)** - `kind` is free text and never matched to the referenced operation, the herd need not be a covered species, and no grazing operation is required; any completed field/herd work corroborates a grass-fed record.
- **GFA-04 (High)** - `#certificationRecordsComplete` demands a record in the new calendar year from day 1, while `#certificationExpectedRecords` still reports the old count, and no alert or deadline names the requirement; the first Night of the new year can suspend at the published 20% chance even for a compliant year-0 operator.
- **GFA-06 (Medium)** - `FieldHistoryEntry` has no `day`, so field history never corroborates; work orders corroborate on `dueDay`, which may precede actual completion.
