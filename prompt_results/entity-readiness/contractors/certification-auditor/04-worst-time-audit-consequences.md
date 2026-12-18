# Stage 4 - Worst time to engage and audit consequences

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

Enrolling with incomplete records, claiming a premium before transition
completes, or selling while suspended must have defined costs.
`certificationRecordsComplete` must be a live gate, an incomplete record must
fail the audit, and a false claim must trigger suspension rather than a silent
cash gain.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Completeness is a live gate | `src/farmbench/engine/certifications.ts:1132-1150` computes the paid percentage with `requireRecords: true`; `certificationPremiumPct` skips applications failing `certificationRecordsComplete` (`:316-320`, `:594-625`) | source-verified |
| Incomplete records fail the audit | `auditCertificationsNight` audits only certified applications with incomplete records and suspends on a firing draw (`:772-824`); the sale path suspends on a firing draw (`:1154-1180`) | source-verified |
| No silent cash gain on a false claim | With incomplete records the premium is 0 whatever the draw; `premiumWithheldReason` and the `CERTIFICATION_PREMIUM_WITHHELD` notice explain it (`:1181-1204`); only suspension/fine add cost | source-verified |
| Claim before transition is unpaid | `activeCertifications` requires derived status `certified` (`:246-269`); a 3-year organic application is `applying` and contributes nothing | source-verified |
| Selling while suspended | A suspended application is not active; no premium. The sale itself is not blocked (module header `:1-5` says nothing blocks a sale) | source-verified |
| Fine is deterministic and balanced | `settleCertificationFraudFines` (`:666-730`): `fines` debit 50,000 c per caught claim (`INSPECTION_FINE_CENTS.certification_fraud`, `compliance.ts:812-838`), `cash` credit up to available cash, remainder `accounts_payable`; the violation is marked `inspected: true` so the lottery cannot double-charge | source-verified |
| Reinstatement cost | `certificationReinstatementFeeCents` = per-acre fee x acres (`:954-967`); `reinstate_certification` requires derived suspended status and cash (`registry/compliance.ts:1084-1145`) | source-verified |
| NAV cost of suspension | `src/farmbench/engine/scoring.ts:861-870` books `-feeCents` while suspended and `+feeCents` while certified (CERT-07) | source-verified |
| Audit frequency/period | Night once per application-year; sale per sale day; packet on demand; schedule readout per day (CERT-02) | source-verified |
| Duplicate records can fake completeness | `recordCertificationPractice` appends without dedupe (`:891-926`); `certificationRecordsComplete` counts records per year without uniqueness (`:606-623`); `certificationEvidenceCorroborated` only matches one completed work day (`:533-575`); `assertCertifications` does not check uniqueness (`invariants-extra.ts:930-952`) | source-verified (CERT-01) |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `log_certification_record`, `get_certifications`, `reinstate_certification`, sale tools, `compile_audit_packet` | source-verified |
| Exact schema | record: applicationId/application_id/id, fieldId/field_id, herdId/herd_id, kind/recordKind/record_kind, day 1-365, yearIndex >= 0. reinstate: generated schema with applicationId/application_id | source-verified |
| Registration / availability predicate | `M/A/E`; no predicates | source-verified |
| Handler | `certification.ts` (record), `compliance.ts` (reinstate), sale handlers | source-verified |
| Engine mutation | `recordCertificationPractice`, `certificationRecordsComplete`, `certificationAuditFires`, `suspendCertification`, `settleCertificationFraudFines` (private), `reinstateCertification` | source-verified |
| Scheduler/Night caller | `settlementSweepsNight` -> `auditCertificationsNight`; sale inline | source-verified |
| Persisted state and invariants | application `records[]`, `recordCount`, `suspendedUntilDay/YearIndex`, `lastAuditYearIndex/Passed`; compliance violations; ledger | source-verified |
| Observation / alert | `CERTIFICATION_PREMIUM_WITHHELD` notice; sale `premiumWithheldReason`; `namedDeadlines` reinstatement; credentials status | source-verified |
| Ledger / NAV settlement | Fraud fine via `postLedgerEntry`; suspension NAV `-fee`; reinstatement fee `marketing`/`cash` | source-verified |
| Exact source symbols | `certifications.ts#certificationRecordsComplete`, `#certificationEvidenceCorroborated`, `#settleCertificationFraudFines`, `#certificationNightAuditKey`; `compliance.ts#recordViolation`, `#INSPECTION_FINE_CENTS` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Partial.** The dangerous paths have defined costs and a false claim can never
quietly pay: incomplete records zero the premium on every outlet, and a caught
claim costs a 50,000 c fine, a one-year suspension, a `-fee` NAV write-down and
a full per-acre reinstatement fee. Two weaknesses remain. First, duplicates (or
same-day evidence repeated) make an incomplete claim look complete, so the
audit never fires and the premium pays (CERT-01). Second, the draw is applied at
different periods (Night once per year, sale per day, packet on demand), so the
published percentage is not the risk the agent actually faces (CERT-02).
