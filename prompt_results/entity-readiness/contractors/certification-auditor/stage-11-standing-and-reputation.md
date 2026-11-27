# Stage 11: Standing and reputation

Checks whether certification moves buyer standing or reputation bands.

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
| Exact source symbols | `certifications.ts (no adjustReputation)`; `certifications.ts#certificationOutletMatches`; `direct-channels.ts#directStandingDelta` |

## Stage-specific reality

No `adjustReputation` call exists in `certifications.ts`. Buyer standing is moved by direct-channel delivery outcomes (`direct-channels.ts`), not by certification status; suspension affects channel eligibility through `resolveCertificationSale` only where the outlet declares `requires_certification`. Thus the auditor relationship is standing-neutral beyond the paid premium.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Standing-neutral beyond premium | repo-wide scan | source-verified | full |
| Suspension visible at certified outlets | certifications.ts:433-475,884-990 | source-verified | full |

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

Neutrality is explicit and not a cosmetic band.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
