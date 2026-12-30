# Stage 03 — Record and practice duties

**Verdict: Partially functional (source-verified).** `log_certification_record` now refuses evidence-free calls and requires corroborated, dated field/herd work; `certificationRecordsComplete` gates the premium and observation. However, a second live writer (`assign_task(kind='records_filing')`) still increments the bare counter without evidence (LC-05), and the withheld-premium notice points at the wrong next tool (LC-04).

## Scope

Record evidence creation, corroboration, survival across the audit, and the consequence of a missing record.

## Trace

| Step | Detail | Symbol — evidence |
|---|---|---|
| Tool | `log_certification_record`, order 76, domain `certification`, phase `M/A/E`; props `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` 1..365, `yearIndex`/`year_index` | `tools/registry/certification.ts` (line 248) — source-verified |
| Evidence gate | handler builds `evidence` only when a field or herd id and a kind are supplied; otherwise returns `VALIDATION_ERROR` naming the required evidence | same, lines 281–300 — source-verified |
| Existence gate | fieldId must exist in `state.fields`; herdId must exist in `state.livestock`; else `VALIDATION_ERROR` | same, lines 302–315 — source-verified |
| Corroboration | `certificationEvidenceCorroborated` refuses a future day, requires an existing field with a `complete` work order whose `dueDay`/`dueYearIndex` equal the evidence date, or an existing herd with a procedure on that day/year; else `VALIDATION_ERROR` | `engine/certifications.ts#certificationEvidenceCorroborated` (line 557) — source-verified |
| Persisted record | `recordCertificationPractice` appends the evidence row and increments `recordCount` | `engine/certifications.ts#recordCertificationPractice` (line 985) — source-verified |
| Complete rule | `certificationRecordsComplete` requires a `certified` status, positive annual requirement (1 for `local_csa`), and at least one evidence-bearing record for **every** crop year from `startedAt.yearIndex` to the current year | `engine/certifications.ts#certificationRecordsComplete` (line 614) — source-verified |
| Sale consequence | `resolveCertificationSale` computes `premiumPct` with `requireRecords: true`, so incomplete records ⇒ 0%; it returns `premiumWithheldReason`, `recordsIncompleteApplicationIds`, and a `CERTIFICATION_PREMIUM_WITHHELD` notice; `sell_direct` returns `enablingTool: 'log_certification_record'` | `engine/certifications.ts#resolveCertificationSale` (lines 1226–1310); `tools/registry/market-channels.ts` (line 1469) — source-verified |
| Audit consequence | incomplete records feed `certificationAuditDecision` → on a fired draw `suspendCertification` (365 days) + `recordViolation('certification_fraud')` + 50,000c fine; ran from Night (`auditCertificationsNight`) and from the sale resolver | `engine/certifications.ts#auditCertificationsNight` (line 839), `#resolveCertificationSale` (line 1256) — source-verified |
| Observation | `get_certifications` and `buildSalesObservationSlices` publish `recordsComplete`, `recordCount`, `expectedRecords`, `cropIds`, and an enabling tool | `tools/registry/certification.ts` lines 448–490; `engine/observe-views.ts` lines 2410–2465 — source-verified |
| Invariants | `assertCertifications` accepts bounded dated record rows; a record must carry `day`, `yearIndex`, `kind` and a field or herd id | `state/invariants-extra.ts` lines 999–1022 — source-verified |

## Evidence matrix

| Concern | Tool / action | Predicate | Engine | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| File evidence | `log_certification_record` | existing field/herd + kind + day/year + corroborated completed work | `certificationEvidenceCorroborated` → `recordCertificationPractice` | `application.records[]`, `recordCount` | returns `recordsComplete`, `recordCount`, `evidenceFiled` | `certifications.ts#recordCertificationPractice` (line 985) | source-verified |
| Survive audit | `resolveCertificationSale`, `get_certifications`, `compile_audit_packet`, observation | `certificationRecordsComplete` true | same predicate everywhere | `records` retained (except LC-01 on reinstatement) | `recordsComplete` | `certifications.ts#certificationRecordsComplete` (line 614) | source-verified |
| Missing record | `sell_direct`/`sell_spot` | records incomplete | premium 0 (`requireRecords: true`) | `CERTIFICATION_PREMIUM_WITHHELD` notice | `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `enablingTool: log_certification_record` | `certifications.ts#resolveCertificationSale` | source-verified |
| Audit | Night / sale | seeded `audit_probability_pct = 10` | `certificationAuditDecision` → `suspendCertification` + violation + fine | suspension fields, violation, ledger | `suspendedApplicationIds`, `certificationFraudCaught` | `certifications.ts#certificationAuditFires` (line 654) | source-verified |
| Evidence-free write | `assign_task(kind='records_filing')` | attendance ≠ no_show and target is an application id | `recordCertificationPractice(state, id)` with no evidence | increments `recordCount` only | `recordCount` can exceed evidence rows (**LC-05**) | `tools/registry/labor.ts` line 1484 | source-verified |

## Issues

- **LC-05 (Low)** `assign_task(kind='records_filing')` still increments `recordCount` without adding dated evidence, so `recordCount` and `recordsComplete` can disagree.
- **LC-04 (Low)** the state notice created on withholding maps its enabling tool to `apply_certification`, not the actionable `log_certification_record`.
- Duplicate identical evidence rows are accepted (no dedupe). For `local_csa` (`annual_record_requirement = 1`) this does not change completeness, so it is not reported here.
- **LC-03 (Medium)** the annual audit can evaluate before the record is actually due — see stage 05.
