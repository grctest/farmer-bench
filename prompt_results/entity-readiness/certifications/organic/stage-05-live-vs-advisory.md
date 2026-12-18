# Stage 5 - Live path versus advisory (`organic`)

**Stage verdict: Pass for liveness; not reachable for `organic` in 365 days.** Every named helper is live and consequential for a certified claim: `recordCertificationPractice` writes evidence, `certificationAuditFires` drives three audit surfaces, `suspendCertification` changes status, premium and NAV, and `certificationRecordsComplete` gates the premium. None of them can act on `organic` before ordinal 1096, because the audit surfaces iterate only certified applications. No audit or suspension was found that changes only a notice on the Night/sale path; the inspection-packet path is the exception (it suspends without a fine).

- Fixed scenario: standard opening; an `organic` application started day 1; a hypothetical certified continuation after day 1096.
- Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `recordCertificationPractice` has live public callers | `source-verified` | `registry/certification.ts:348`; `registry/labor.ts:1450` | writes `records[]` / `recordCount` |
| `certificationAuditFires` is seeded and shared | `source-verified` | `certifications.ts:785` (Night), `1160` (sale), `registry/certification.ts:58` (readout schedule), `labour-management.ts:468` (packet) | one `uniform(seed,'events',day,rngPhaseCoordinate(year,'night','certification',appId),0)` draw per application/day |
| The Night audit runs in the settlement sweep | `source-verified` | `engine/finance/lending-night.ts#settlementSweepsNight` lines 132-144; `engine/finance-system.ts:121,151-153`; `engine/systems.ts:112` | called when an application exists; definitions = catalog + transitional fallback |
| Night audit audits only certified applications | `source-verified` | `#auditCertificationsNight` uses `activeCertifications` (762-766) | an `applying` organic claim is never audited |
| Night audit is once per application-year | `source-verified` | `#certificationNightAuditKey` (652-657); marker check 776-783 | marker `certification_audited:<id>:<year>` |
| Suspension is consequential, not notice-only | `source-verified` | `#suspendCertification` (929-952); `#settleCertificationFraudFines` (666-730) | status `suspended` for 365 days, premium zeroed, 50,000c fine posted (cash/payable), violation recorded |
| Records availability is checked before any suspension | `source-verified` | `#auditCertificationsNight` line 773 | complete records skip the draw entirely |
| Sale audit shares the same consequences | `source-verified` | `#resolveCertificationSale` 1154-1180 | fine + violation + notice on a fired draw |
| `certificationRecordsComplete` gates premium and packet readiness | `source-verified` | `certifications.ts:318,773,1155`; `observe-views.ts:1633`; `labour-management.ts:416,464` | single completeness authority |
| `reinstate_certification` is a real paid recovery tool | `source-verified` | `registry/compliance.ts:1040-1189`; `#reinstateCertification`; `#certificationReinstatementFeeCents` | fee = per-acre fee x acres, ledger posting, status restored |
| `compile_audit_packet` runs the seeded audit and returns its outcome | `source-verified` | `registry/labor.ts:1864-1933`; `labour-management.ts#applyCertificationInspection` (442-501) | suspends fired applications |
| `compile_audit_packet` returns the run seed | `source-verified` | `registry/labor.ts:1929` `seed: inspectionSeed` | seed disclosed in tool data |
| Packet audit does not record a violation or post a fine | `source-verified` | `labour-management.ts:459-480` | only `suspendCertification`; no `recordViolation`/ledger |
| Packet `ready` flag is `every(recordsComplete)` | `source-verified` | `labour-management.ts:421-433` | an `applying` application (always incomplete) forces `ready: false` |
| Reinstatement drops records | `source-verified` | `certifications.ts:988-1013` | `records` omitted from the rebuilt application |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | `log_certification_record`, `compile_audit_packet` (labor domain, order 49.8, `M/A/E`; args `enforceInspection`), `reinstate_certification` (compliance domain, order 77.5, `M/A/E`; application id aliases), `get_certifications`. |
| Registration and availability predicate | All in `TOOL_REGISTRY`; no availability/prerequisite gate; phase `M/A/E` (except `get_certifications` `*`). |
| Handler | Certification record at `registry/certification.ts:283-387`; packet at `registry/labor.ts:1872-1932`; reinstatement at `registry/compliance.ts:1048-1187`. |
| Engine mutation | `recordCertificationPractice`; `applyCertificationInspection` -> `suspendCertification`; `reinstateCertification`; `settleCertificationFraudFines`; `recordViolation`. |
| Scheduler / Night caller | `settlementSweepsNight` -> `auditCertificationsNight` in the Night composer; the sale audit runs inside sale handlers; the packet audit runs on agent call. |
| Persisted state and invariants | `extendedSystems.certifications` (status, suspendedUntil day/year, lastAuditYearIndex/Passed, records), `extendedSystems.compliance.violations`, `programsState.applications` audit markers, ledger fines. Validated by `assertCertifications` and the ledger/hub invariants. |
| Observation / alert | `get_certifications` audit history and schedule; `NOTICE-CERT-PREMIUM-WITHHELD`; reinstatement deadline alert; `get_nmp_status` certification row; packet result `passed/suspended/fired/missed` ids. |
| Ledger / NAV settlement | Fraud fine 50,000c per caught claim to `fines` with cash and `accounts_payable` contra; suspension moves `certificationNavCents` by -2x fee (stage 8). Reinstatement debits `marketing` and credits `cash`. |
| Exact source symbols | `auditCertificationsNight`; `certificationAuditFires`; `suspendCertification`; `certificationRecordsComplete`; `recordCertificationPractice`; `applyCertificationInspection`; `compileInspectionPacket`; `reinstateCertification`; `settlementSweepsNight`. |
| Evidence class | `source-verified`. |

## Findings in this stage

- **CER-10 (High)** - `compile_audit_packet` publishes the run seed (`seed: inspectionSeed`), which addresses every seeded draw in the run, including weather, markets and the audit itself. This is a free oracle leak on a public certification tool.
- **CER-25 (Medium)** - `compileInspectionPacket.ready` is false forever once any multi-year application exists, because `recordsComplete` requires certified status; the flag contradicts the packet audit, which ignores such applications.
- **CER-26 (Medium)** - a caught claim in the inspection packet is suspended but no `certification_fraud` violation or fine is recorded, while the Night and sale audits fine the identical seeded draw; the same offence has two prices.
- **CER-11 (High)** - the reinstatement path rebuilds the application without its records (see stage 3).

## What would verify it (not run)

Fixed-seed sequence on a certified zero-transition claim with one missing record: (1) `compile_audit_packet {enforceInspection:true}` -> verify the result contains no seed, that a fired draw suspends and also records a violation/fine after a fix; (2) `reinstate_certification` -> verify records survive and the next audit can pass. Negative: complete records -> no audit draw, no suspension, no fine.
