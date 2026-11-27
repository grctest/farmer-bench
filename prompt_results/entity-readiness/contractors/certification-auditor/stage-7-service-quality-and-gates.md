# Stage 7: Service quality and gates

Checks Night audit execution, record completeness and status flips.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `certificationToolEntries`: `apply_certification`, `log_certification_record`, `get_certifications`; `reinstate_certification` registered in `tools/registry/compliance.ts#complianceToolEntries`. No `hire_inspector` tool anywhere. |
| Exported schema | Generated fallback schemas; enrollment requires an explicit confirmation when a transition cannot finish in 365 days (`certification.ts#certificationUnreachableThisRun`); record/log tools admit field/herd evidence keys. |
| Registration / availability | Each tool registered once; `TOOL_BY_NAME` duplicate guard; no livestock-only gate on certification tools. |
| Handler | `src/farmbench/engine/certifications.ts#createCertificationApplication#recordCertificationPractice#auditCertificationsNight#suspendCertification#reinstateCertification#resolveCertificationSale`; compliance registry hosts reinstatement entry. |
| Engine mutation | Enrollment appends an application on `extendedSystems.certifications`; records/audit mutate `lastAuditYearIndex`, `lastAuditPassed` and suspension state; false claims post a fine and a violation marker. |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls `auditCertificationsNight` (`lending-night.ts:132`); `labour-management.ts:474` also uses `certificationAuditFires`. |
| Persisted state / invariants | `extendedSystems.certifications.applications` and `programsState.applications` markers; `assertCertifications` validates the seam via `assertStateInvariants` (`invariants.ts:171`). |
| Observation / alert | `get_certifications` and observation alerts publish eligibility, transition remaining, audit status and reinstatement enabling tool (`observe-alerts.ts:570`). |
| Ledger / NAV settlement | Per-acre costs post at enrollment; certified premiums are applied by `resolveCertificationSale` across spot, direct, forage, livestock and specialty outlets; false-claim fines post through `settleCertificationFraudFines`. |
| Exact source symbols | `lending-night.ts#settlementSweepsNight`; `certifications.ts#auditCertificationsNight#suspendCertification#certificationRecordsComplete`; `compliance.ts#reinstate_certification` |

## Stage-specific reality

`auditCertificationsNight` is called by `settlementSweepsNight` (`lending-night.ts:132`), checks `certificationRecordsComplete`, draws `certificationAuditFires`, flips status via `suspendCertification` and records `lastAuditPassed: false` for incomplete records (`certifications.ts:592-690`). `reinstateCertification` is a registered tool in `compliance.ts:903`. `certificationRecordsComplete` reads expected records from `certificationExpectedRecords` (`:269-286`) and requires corroborated evidence (`certificationEvidenceCorroborated`, `:388-432`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Night audit caller live | lending-night.ts:132 | source-verified | full |
| Completeness and false-claim gates consume persisted records | certifications.ts:269-432,592-690 | source-verified | full |
| Published per-year probability not honored | certifications.ts:499-501 | source-verified | defect — M-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

M-1

## Stage verdict

Gates are live; only the per-day vs per-year probability semantics are wrong.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
