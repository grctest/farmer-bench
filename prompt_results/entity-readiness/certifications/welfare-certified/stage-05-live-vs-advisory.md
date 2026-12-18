# Stage 5 - Live path versus advisory

**Question.** Are `recordCertificationPractice`, `certificationAuditFires`,
`suspendCertification` and `certificationRecordsComplete` live, seeded and
consequential - and is any audit or suspension notice-only?

**Verdict: PASS**, with one outlet caveat: `recordWelfareReputation` is live
but only at `send_to_processing`, and the certification is not a condition of
it.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Exposed | Each named helper is exported and reachable from a registered tool, a Night pass or observation | source-verified (caller list below) | PASS |
| Executed | `recordCertificationPractice` is called by `log_certification_record` | source-verified (`certification.ts` L348) | PASS |
| Seeded | `certificationAuditFires` draws on the `events` stream from the run seed, year, day and application id | source-verified (`certifications.ts` L630-649) | PASS |
| Consequential | `suspendCertification` sets suspension 365 days out, drops the app from `activeCertifications`, and is paired with a violation and a fine | source-verified (`certifications.ts` L929-952, L1145-1181; `lending-night.ts` L132-144) | PASS |
| Consequential | `certificationRecordsComplete` gates the paid premium and the audit | source-verified (`resolveCertificationSale` L1132, L1155; `auditCertificationsNight` L773) | PASS |
| Not notice-only | No audit path changes only a notice | source-verified: suspension + violation + ledger fine | PASS |
| Standing | `recordWelfareReputation` has a live caller with a state-derived score | source-verified (`markets.ts` L1915) | PASS (single outlet) |
| Recovery | A suspended claim has a live paid reinstatement path | source-verified (`compliance.ts#reinstate_certification` L1042) - but destructive (`WEL-02`) | PARTIAL |

## Caller map (every named helper)

| Helper | Live callers (source) | Verdict |
|---|---|---|
| `recordCertificationPractice` | `tools/registry/certification.ts` L348 (`log_certification_record`); public engine barrel re-export | live |
| `certificationAuditFires` | `certifications.ts#auditCertificationsNight` L785; `#resolveCertificationSale` L1160; `tools/registry/certification.ts#seededAuditSchedule` L58 | live, seeded |
| `suspendCertification` | `certifications.ts#auditCertificationsNight` L815; `#resolveCertificationSale` L1171; `labour-management.ts#applyCertificationInspection` L475 (reached by `compile_audit_packet` with `enforceInspection`) | live |
| `certificationRecordsComplete` | `certifications.ts` L318 (premium), L599 (definition), L773 (Night audit), L1155 (sale audit); `tools/registry/certification.ts` L361, L468; `observe-views.ts` L1149, L1229, L1633; `labour-management.ts` L416, L464 | live |
| `recordWelfareReputation` | `tools/registry/markets.ts` L1915 (`send_to_processing`) | live, one outlet |
| `auditCertificationsNight` | `lending-night.ts#settlementSweepsNight` L134 | live |
| `reinstateCertification` | `tools/registry/compliance.ts` L1146 | live (destructive) |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 5.1 | `log_certification_record` | `M/A/E` | `certification.ts` L283 | appends corroborated record | none | records on application | recordsComplete in result | none | `recordCertificationPractice` | source-verified |
| 5.2 | none (Night) | every Night with applications | `lending-night.ts` L134 | seeded audit -> suspend/violation/fine | finance Night | suspension fields, violations, markers | suspended status, reinstatement deadline | 50,000c fine | `auditCertificationsNight` | source-verified |
| 5.3 | any covered sale | sale handlers | `resolveCertificationSale` | seeded audit at sale, premium withheld/applied | none | same | result fields | premium / fine | `resolveCertificationSale` | source-verified |
| 5.4 | `send_to_processing` | order 66 | `markets.ts` L1424 | `recordWelfareReputation` after settlement | receivable collection | processor reputation | before/after standing | price read pre-sale | `reputation.ts#recordWelfareReputation` | source-verified |
| 5.5 | `compile_audit_packet` (`enforceInspection: true`) | compliance tool | `labour-management.ts#applyCertificationInspection` | seeded suspension of incomplete claims | none | suspension | packet result lists passed/suspended/missed | none | `applyCertificationInspection` L442 | source-verified |

## Caveat

The welfare certification does not gate or trigger `recordWelfareReputation`:
the call happens for every processed herd, certified or not. So the standing
movement is a general livestock consequence, not a certification duty. It
still satisfies the prompt's "moves processor standing" check, but it does not
make the certification itself reputation-bearing.

## Findings

- `WEL-05` (Medium): standing movement only at one outlet.
- `WEL-02` (High): the recovery path exists but destroys records.
