# Stage 1: Identity, service ID and discovery

Checks the six program definitions and the absent inspector tool.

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
| Exact source symbols | `catalog/data/certifications/certifications.json`; `tools/registry/certification.ts#certificationToolEntries`; `tools/registry/compliance.ts:903`; `engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` |

## Stage-specific reality

`src/farmbench/catalog/data/certifications/certifications.json` defines organic (3y, 25%, 18%, 3000c/ac), organic_transitional (0y, 35%, 9%, 1500), welfare_certified (1y, 20%, 8%, 1500), grass_fed (1y, 20%, 10%, 1200), local_csa (0y, 10%, 12%, 800) and pollinator_friendly (2y, 15%, 6%, 1000). `certificationToolEntries` has three tools; `reinstate_certification` is in `compliance.ts`; no `hire_inspector` exists repo-wide (H-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Six programs with published terms | certifications.json | source-verified | full |
| No hire_inspector; seeded audits only | repo-wide scan | source-verified | full — discovery gap H-1 |
| Enrollment/reinstatement exposed once | certification.ts:46-440; compliance.ts:903 | source-verified | full |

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

H-1

## Stage verdict

Programs are resolvable; the missing inspector is a documented discovery characteristic, not a dead helper.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
