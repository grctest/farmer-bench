# Stage 7 - Service quality and gates

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

`certificationAuditFires` and `auditCertificationsNight` must actually run at
Night, `certificationRecordsComplete` must check real records, and
`suspendCertification`/`reinstate_certification` must flip persisted status. A
failed audit must reduce status rather than only emit a notice, and a false
claim must be caught.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Night caller actually runs | `src/farmbench/engine/finance-system.ts:183` calls `settlementSweepsNight` only in the Night phase; `src/farmbench/engine/finance/lending-night.ts:132-144` calls `auditCertificationsNight` when applications exist; the finance system is part of the canonical tick set (`src/farmbench/engine/systems.ts:152-219`) | source-verified |
| Audit draw runs | `certifications.ts:772-824`: for each active incomplete application it records a year marker, draws `certificationAuditFires`, suspends on fire, records a violation, and settles fines | source-verified |
| Completeness checks real records | `certifications.ts:594-625` filters `records` through `certificationRecordHasEvidence` (:355-369: field or herd id, kind, day 1-365, yearIndex >= 0) | source-verified |
| Suspension flips persisted status | `suspendCertification` (:929-952) writes `status: 'suspended'`, `suspendedUntilDay/YearIndex`, `lastAuditPassed: false` | source-verified |
| Reinstatement flips persisted status | `reinstateCertification` (:974-1015) drops the suspension bounds and recomputes `status`; the tool charges the fee and returns the restored status (`registry/compliance.ts:1146-1186`) | source-verified |
| Failed audit reduces status | On fire, status becomes `suspended` (not merely a notice) at both Night (`:815-823`) and sale (`:1171-1179`) | source-verified |
| False claim caught | The draw suspends and fines; the premium is withheld regardless (`:1181-1211`) | source-verified |
| Audit can be evaded | Duplicate records satisfy completeness (CERT-01), and `compile_audit_packet` runs the draw on demand (CERT-09) | source-verified |
| Audit schedule and period disagree | `registry/certification.ts:42-74` computes a day-by-day schedule (about 128 firing days at 35 %, 91 at 25 %) while Night audits at most once per application-year (`certifications.ts:776-783`) | source-verified (CERT-02) |
| Skipped draw is recorded as a failed pass | `certifications.ts:791-802` writes `lastAuditPassed: false` even when the draw misses; the skip marker is separate (`:832-835`) | source-verified (CERT-18) |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `get_certifications`, `log_certification_record`, `reinstate_certification`, `compile_audit_packet`, sale tools | source-verified |
| Exact schema | record/reinstate/sale schemas as in stages 1 and 4; packet admits `enforceInspection` | source-verified |
| Registration / availability predicate | `M/A/E` (get `*`); no predicates | source-verified |
| Handler | `certification.ts`, `compliance.ts`, `labor.ts`, sale handlers | source-verified |
| Engine mutation | `certificationAuditFires`, `auditCertificationsNight`, `certificationRecordsComplete`, `suspendCertification`, `reinstateCertification`, `applyCertificationInspection` | source-verified |
| Scheduler/Night caller | `finance-system.ts#createFinanceSystem` -> `settlementSweepsNight` -> `auditCertificationsNight` | source-verified |
| Persisted state and invariants | applications (status, audit fields, records), `programsState.applications` markers (`certification_audited:`, `cert_audit_skipped:`), violations, ledger; `assertCertifications` | source-verified |
| Observation / alert | `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped`, `auditSchedule`; reinstatement and transition deadlines | source-verified |
| Ledger / NAV settlement | Fraud fine `fines`/`cash`/`accounts_payable`; suspension NAV `-fee`; reinstatement fee `marketing`/`cash` | source-verified |
| Exact source symbols | `certifications.ts#auditCertificationsNight`, `#certificationAuditFires`, `#certificationRecordsComplete`, `#suspendCertification`; `labour-management.ts#applyCertificationInspection` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Partial.** The Night path is genuinely wired and runs in the canonical tick
set; a failed audit changes persisted status, and reinstatement changes it
back for a fee. The gate is not a real quality check: it only inspects
applications whose records are already incomplete, and "complete" means only
that N evidenced rows exist per year - duplicates of one work day pass
(CERT-01). A compliant application is never audited at all, so the published
probability is never applied to it. `compile_audit_packet` adds a second,
on-demand draw that suspends without the fine or violation the Night/sale
paths post (CERT-09), and the per-day schedule readout does not describe the
once-per-year Night audit (CERT-02).
