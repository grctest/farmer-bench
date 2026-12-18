# Stage 7 - Failure modes and recovery (`organic`)

**Stage verdict: Partial.** Each organic rejection I traced is specific and non-destructive, and the caller cannot forge a premium. Recovery is weaker: there is no annual-record deadline to miss or recover from, reinstatement destroys evidence and forges a passed audit, the inspection packet prices the same offence differently, and same-category duplicate enrolment is admitted. No path mints cash from a rejection.

- Fixed scenario: standard opening; `organic` enrolled; failures attempted on the same state.
- Evidence: `source-verified`; no runtime probe.

## Failure-mode matrix

| Failure | Trigger | Engine/tool response | Destructive? | Recoverable? | Source |
|---|---|---|---|---|---|
| Unknown certification | `apply_certification` with an id not in catalog/fallback | `UNKNOWN_CERTIFICATION` + id | No | Yes - read `get_certifications` for valid ids | `registry/certification.ts:112-121` |
| Invalid acres | acres <= 0, non-finite or > total field acres | `VALIDATION_ERROR` + `acres`, `totalAcres` | No | Yes - retry with valid acres | 137-152 |
| Unreachable transition | `organic` without `confirm:true` | `CONFIRM_REQUIRED` + reason, daysRemaining, feeCents | No | Yes - pass `confirm:true` to pay anyway | 159-179 |
| Practice ineligible | no covered crop acreage/stand/history (organic) | `FIELD_PRACTICE_INELIGIBLE` + reason | No | Yes - plant or hold a covered crop; reason is specific but there is no `enablingTool` | 180-187; `#certificationPracticeReady` |
| Insufficient funds | cash < fee | `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line` | No | Yes | 188-197 |
| Duplicate enrolment (same id) | a non-expired application for the same `certificationId` | `ALREADY_ENROLLED` + applicationId | No | Yes - use the existing application | 122-136 |
| Duplicate enrolment (same category, different id) | `organic` then `organic_transitional` | Accepted; second application and fee | No | Not blocked | `#apply_certification` dedupe key; **CER-41** |
| Record without evidence | missing field/herd, kind, day or year | `VALIDATION_ERROR` + reason | No | Yes - supply dated work reference | `log_certification_record` 300-320 |
| Record with unknown field/herd | id not in state | `VALIDATION_ERROR` + reason | No | Yes | 321-335 |
| Record not corroborated | no completed work on the declared date, or future date | `VALIDATION_ERROR` + reason | No | Yes - date it to real completed work | 336-346 |
| Record for unknown application | `recordCertificationPractice` throws `RangeError` | Caught -> `UNKNOWN_CERTIFICATION` + message | No | Yes | 347-386 |
| Duplicate evidence | same work filed again | Accepted; counts toward annual requirement | No | Not detected | **CER-24** |
| Missing records at sale | certified claim, records incomplete | Premium 0; `premiumWithheldReason`; notice; possible seeded audit -> suspension + 50,000c fine | Sale continues; audit may suspend | Yes - file records, `reinstate_certification` | `resolveCertificationSale` 1154-1204 |
| Missing records at Night | certified claim, records incomplete, yearly draw fires | Suspension + fine + violation | Suspends | Yes - file records + reinstate | `auditCertificationsNight` 748-849 |
| Missed deadline | no record deadline is tracked; only audited at sale/Night | No specific "record due" rejection or alert exists | - | Not modelled | `observe-alerts.ts` certification block; **CER-28** |
| Lapsed record | records never lapse by age; completeness is per year | Premium withheld if a year has fewer than annual records | - | Yes - file for that year | `#certificationRecordsComplete` |
| Ineligible crop/outlet | crop not covered; outlet requires a different cert | Silent 0 premium (no reason); only `local_csa` outlet-matched | No | Discoverable through `get_certifications.eligibleCrops` | `#certificationCoversCrop`, `#certificationOutletMatches` |
| Caller-forged premium | caller passes price/grade/certification keys | Ignored and echoed in `ignoredArgs`; premium computed from state | No | n/a | sale handlers' `ignoredArgs` |
| Reinstatement | suspended application + fee | Ledger fee, status restored, `lastAuditPassed: true`, **records dropped** | Yes (records) | Partial - refile records | `registry/compliance.ts:1040-1189`; `#reinstateCertification`; **CER-11** |
| Duplicate fine | multiple audit surfaces | Night marker once/year; sale audit can re-fire after reinstatement; inspection lottery skips `inspected` violations | No | - | `certificationNightAuditKey`; `settleCertificationFraudFines`; `compliance-night.ts` |
| Packet audit | `compile_audit_packet` with incomplete certified claim | Suspension only, no violation/fine; returns the run seed | Suspends | Yes - reinstate | `labour-management.ts:442-501`; `registry/labor.ts:1929`; **CER-26**, **CER-10** |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | `apply_certification`, `log_certification_record`, `get_certifications`, `compile_audit_packet`, `reinstate_certification` (schemas as in stages 2, 3, 5). |
| Registration and availability predicate | All registered in `TOOL_REGISTRY`; `M/A/E` mutations, `*` reads; no state gate. |
| Handler | Certification registry (stages 2-3), labor packet (`registry/labor.ts:1872-1932`), compliance reinstatement (`registry/compliance.ts:1048-1187`). |
| Engine mutation | Only on success: application append, record append, suspension/violation/fine, reinstatement. Rejections return the same state object. |
| Scheduler / Night caller | Night audit (stage 5) is the only automatic enforcement; no record-due scheduler exists. |
| Persisted state and invariants | Same certification/violation/ledger seams as stages 3-5; invariants reject malformed writes at commit. |
| Observation / alert | Result codes and reasons; `NOTICE-CERT-PREMIUM-WITHHELD`; `NOTICE-AUDIT-PASSED/FAILED`; reinstatement deadline; `get_nmp_status` row. |
| Ledger / NAV settlement | Only the fraud fine and reinstatement fee post; a rejected call posts nothing. |
| Exact source symbols | `apply_certification`; `log_certification_record`; `resolveCertificationSale`; `auditCertificationsNight`; `reinstateCertification`; `applyCertificationInspection`; `recordViolation`; `settleCertificationFraudFines`. |
| Evidence class | `source-verified`. |

## Findings in this stage

- **CER-41 (Low)** - duplicate enrolment across same-category ids is admitted.
- **CER-11 (High)** - reinstatement destroys records and marks `lastAuditPassed: true` without an audit.
- **CER-26 (Medium)** - packet audit suspends without a fine while Night/sale audit fines the same draw.
- **CER-24 (Medium)** - duplicate evidence is not rejected as a duplicate.
- **CER-27 (Medium)** - elevator settlement discards the audit after the fine makes its ticket reconciliation fail.
- **CER-28 (Medium)** - no record-due deadline or alert exists, so a "missed deadline" failure mode is not modelled.
- **CER-35 (Medium)** - the advertised next step for an applying claim is a dead end.

## What would verify it (not run)

Fixed-seed negative battery: each rejection above returns its specific code with `stateHashBefore == stateHash` (the dispatcher publishes the pre-call hash when state is untouched) and cash unchanged. Recovery battery: suspend a certified claim, reinstate, and assert records survive and the next audit can pass. Duplicate battery: file the same corroborated record twice and assert the annual requirement is not satisfied after a fix.
