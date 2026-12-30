# 7. Service quality and gates

**Stage verdict: PARTIAL (source-verified) — the seeded audit runs at Night and on sale/packet paths, but the audit outcome bookkeeping can crash the invariant hub and the Night suspension is not notified.**

`certificationAuditFires` and `auditCertificationsNight` are wired into the Night composer and actually run; `certificationRecordsComplete` checks real dated evidence; `suspendCertification` and `reinstate_certification` flip persisted status; a failed audit writes a violation and fine (sale path) rather than only a notice.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Audit draw | `certificationAuditFires` → per-application, per-year uniform draw thresholded by `audit_probability_pct` | `certifications.ts#certificationAuditFires` | source-verified |
| Single decision authority | `certificationAuditDecision` persists `certification_audited:<id>:<year>:fired|skipped` once; `withCertificationAuditMarker` appends if absent | `certifications.ts#certificationAuditDecision`, `#withCertificationAuditMarker` | source-verified |
| Night caller | `settlementSweepsNight` calls `auditCertificationsNight` with the catalog definitions; `createFinanceSystem` supplies `ctx.certificationDefinitions` from `systems.ts` (`catalog.certifications.certifications`) and runs only in the `night` phase | `finance/lending-night.ts:179-193`; `finance-system.ts:128-190`; `systems.ts:122` | source-verified |
| Night audit | Active incomplete claims: skip if the base marker exists; record `lastAuditYearIndex`; suspend + `recordViolation` on a fired draw; fine the caught set | `certifications.ts#auditCertificationsNight` | source-verified |
| Completeness checks real records | Shape-valid dated field/herd evidence counted per year; corroboration enforced at filing time | `certifications.ts#certificationRecordsComplete`, `#certificationEvidenceCorroborated` | source-verified |
| Suspend flips persisted status | Sets `status: 'suspended'`, `suspendedUntilDay/YearIndex`; persists | `certifications.ts#suspendCertification` | source-verified |
| Reinstate flips persisted status | Requires derived status `suspended`; charges fee; recomputes derived status | `registry/compliance.ts#reinstate_certification`; `certifications.ts#reinstateCertification` | source-verified |
| Failed audit reduces status | Yes; plus violation and 50,000¢ fine (sale/Night paths); the `compile_audit_packet` path suspends without the fine (CA-13) | `certifications.ts#settleCertificationFraudFines`; `labour-management.ts#applyCertificationInspection` | source-verified |
| False claim caught | A sale on an incomplete claim with a fired draw suspends, zeroes the premium and fines | `certifications.ts#resolveCertificationSale` | source-verified |
| Duplicate marker crash | Night appends the outcome marker even when it is already persisted → duplicate `programsState.applications` → `assertProgramsState` throws | `certifications.ts:880-886, 918-931`; `invariants-extra.ts:2271` | source-verified → CA-01 |
| Observability | Sale path returns `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `premiumWithheldReason`, `enablingTool`; Night path emits no notice and sets `lastAuditPassed: false` on a skipped draw | `certifications.ts`; `observe-alerts.ts` | source-verified → CA-08 |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification` |
| Reachable | PASS | source-verified | Night path wired with catalog definitions |
| Executed | PASS (source-read) | source-verified | Cannot runtime-probe |
| Effective | PASS | source-verified | Status flips, premium withheld, violation + fine posted |
| Observable | PARTIAL | source-verified | Sale path detailed; Night suspension unnotified; `lastAuditPassed` misleading |
| Settled/durable | PASS | source-verified | Fine ledger + persistence |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
