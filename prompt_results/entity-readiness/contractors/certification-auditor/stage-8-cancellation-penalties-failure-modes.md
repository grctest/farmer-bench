# Stage 8: Cancellation, penalties and failure modes

Checks lapsing, audit failure and suspension have non-destructive recoveries.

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
| Exact source symbols | `certifications.ts#certificationStatus#reinstateCertification#certificationReinstatementFeeCents#settleCertificationFraudFines` |

## Stage-specific reality

`certificationStatus` is clock-derived so a suspension lapses without another tool (`certifications.ts:69-103`); `reinstateCertification` charges `certificationReinstatementFeeCents` and flips persisted status (`:819-883`); a false-claim fine posts a balanced entry and a payable when cash is short (`:510-590`). A failed enrollment or missing record leaves state unchanged. No premium is minted while suspended (`resolveCertificationSale`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Recovery path registered and priced | certifications.ts:819-883; compliance.ts:903 | source-verified | full |
| Failed paths do not mint premium | certifications.ts:934-990 | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

none recorded for this stage

## Stage verdict

Failure and recovery paths are non-destructive.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
