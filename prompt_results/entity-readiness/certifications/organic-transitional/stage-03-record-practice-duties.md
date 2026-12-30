# Stage 03 — Record and practice duties

**Verdict: Partially functional (source-verified).** `organic_transitional` records and the audit draw are live, evidence-corroborated and consequential; one auxiliary caller (`assign_task` records_filing) still increments the counter without evidence, and reinstatement discards filed evidence.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `log_certification_record` (order 76, phase `M/A/E`) declares `applicationId`, `fieldId`, `herdId`, `kind`, `day`, `yearIndex` and snake/camel aliases |
| Reachable | Pass | No state prerequisite; `get_certifications` / sales observation return `enablingTool: 'log_certification_record'` while records are incomplete |
| Executed | Pass (source) | Handler validates evidence, existence and corroboration before calling `recordCertificationPractice`; rejects with `VALIDATION_ERROR` otherwise |
| Effective | Pass | `certificationRecordsComplete` requires `annual_record_requirement` dated records per year from `startedAt.yearIndex` to `clock.yearIndex`; gate feeds `resolveCertificationSale` and `auditCertificationsNight` |
| Observable | Pass | `recordCount`, `expectedRecords`, `recordsComplete`, `enablingTool` on `get_certifications` and sales view |
| Settled | Pass | Records persist in `extendedSystems.certifications.applications[].records`; the sale audit suspends and fines on a caught gap |
| Repeatable | Partial | Across a year boundary, two more records are required; `certificationExpectedRecords` under-reports (OT-03) and reinstatement drops records (OT-02) |

## Record gate trace

| Check | Code | Failure code |
|---|---|---|
| Evidence required | `(fieldId \|\| herdId) && kind` non-empty | `VALIDATION_ERROR` with reason |
| Reference exists | field id in `state.fields`; herd id in `state.livestock` | `VALIDATION_ERROR` `fieldId/herdId must reference existing farm work` |
| Dated, not future | `certificationRecordHasEvidence` requires `1<=day<=365`, `yearIndex>=0`; `certificationEvidenceCorroborated` rejects future day/year | `VALIDATION_ERROR` |
| Work corroboration | field: completed work order with matching `dueDay` and `dueYearIndex`; herd: dated procedure matching day/year | `VALIDATION_ERROR` |
| Unknown application | `recordCertificationPractice` throws `RangeError` | `UNKNOWN_CERTIFICATION` |

`certificationRecordsComplete(application, definition, clock)`:
1. `certificationStatus === 'certified'` (for `organic_transitional` always true after enrolment),
2. `annual_record_requirement` (2) is a positive safe integer,
3. filters `records` through `certificationRecordHasEvidence`,
4. requires `records.length > 0` and `clock.yearIndex >= startedAt.yearIndex`,
5. for every year from `startedAt.yearIndex` to `clock.yearIndex`, at least `2` records with that `yearIndex`.

## Audit draw (live, seeded, not bookable)

- `certificationAuditFires(seed, applicationId, definition, clock)` uses `uniform(seed,'events',yearIndex, rngPhaseCoordinate(yearIndex,'night','certification',applicationId),0) < 0.35`.
- `certificationAuditDecision` stamps a `fired` or `skipped` marker into `programsState.applications` so the same application-year cannot re-roll.
- Callers: `auditCertificationsNight` (Night sweep via `settlementSweepsNight`), `resolveCertificationSale` (each sale), `applyCertificationInspection` (`compile_audit_packet`).

## Evidence matrix

| Concern | Tool / action | Schema | Predicate | Handler | Engine | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| File record | `log_certification_record` | `applicationId`/`id`, `fieldId`, `herdId`, `kind`/`recordKind`, `day`, `yearIndex` + aliases | phase `M/A/E` | `certificationToolEntries[1].tool.invoke` | `certificationEvidenceCorroborated`, `recordCertificationPractice`, `certificationRecordsComplete` | `applications[].records[]`, `recordCount` | `recordsComplete`, `recordCount`, `expectedRecords`, `enablingTool` | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` | source-verified |
| Yearly completeness | sale / night / packet | — | `certificationRecordsComplete` | all three consumers | per-year loop over `startedAt.yearIndex..clock.yearIndex` | — | `recordsComplete` | `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | source-verified |
| Seeded draw | — | — | `uniform(...) < 0.35` | `certificationAuditDecision` | `certificationAuditFires` | `certification_audited:<id>:<year>:fired\|skipped` in `programsState.applications` | `auditProbabilityPct`, `lastAuditSkipped` | `certificationAuditFires` | source-verified |
| Counter-only filing | `assign_task kind:records_filing` | labor schema | `kind === 'records_filing'` and target is an application id | `src/farmbench/tools/registry/labor.ts` invoke | `recordCertificationPractice(..., undefined)` | `recordCount` increments, `records[]` unchanged | `recordCount` can rise while `recordsComplete` stays false (OT-06) | `src/farmbench/tools/registry/labor.ts` | source-verified |

## Issues

- **OT-02 (High)** `reinstateCertification` rebuilds the application without `records`, discarding dated evidence.
- **OT-03 (Low)** `certificationExpectedRecords` uses the anniversary formula, so at the start of a new year it reports 2 while the gate requires 4.
- **OT-06 (Medium)** `assign_task` `records_filing` calls `recordCertificationPractice` with no evidence.
