# Stage 5 - Live path versus advisory

Verdict: **Fully functional**. Every named helper has a live caller and a consequence.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `recordCertificationPractice` is called by the record tool | source-verified | `src/farmbench/tools/registry/certification.ts:346-350` |
| `certificationAuditFires` is a seeded draw, called by the Night audit and by the sale resolver | source-verified | `src/farmbench/engine/certifications.ts:569-588`; callers `:724-729` and `:1078-1084` |
| `auditCertificationsNight` is wired into the Night sweep | source-verified | `src/farmbench/engine/finance/lending-night.ts:135-149` inside the settlement chain described at `lat.md/finance-night.md:47` |
| `suspendCertification` changes persisted status and suspension bounds | source-verified | `src/farmbench/engine/certifications.ts:868-891`; called from Night `:754-758` and sale `:1090-1094` |
| A missed audit is not a pass: skipped draws are recorded | source-verified | `certifications.ts:749-752`, `:771-785` (`cert_audit_skipped:` markers); surfaced in `get_certifications` (`certification.ts:468-472`) |
| Suspension is consequential: premium zero, violation, fine | source-verified | `resolveCertificationSale` (`certifications.ts:1088-1129`); `settleCertificationFraudFines` (`:605-669`) |
| Suspension is clock-limited, so it lapses without a tool call | source-verified | `certificationStatus` (`certifications.ts:85-93`); `suspendCertification` default 365 days (`:872-875`) |
| Reinstatement is a paid live tool | source-verified | `src/farmbench/tools/registry/compliance.ts:1036-1180` (`reinstate_certification`), `reinstateCertification` (`certifications.ts:913-954`) |
| `certificationRecordsComplete` is called by observation and the sale gate | source-verified | `src/farmbench/engine/observe-views.ts:1198-1202`; `certifications.ts:712`, `:1074` |

## Complete trace

- **Public tools**: `log_certification_record` (`certification.ts:256`), `get_certifications` (`:391`), `reinstate_certification` (`compliance.ts:1036`).
- **Registration/availability**: `certificationToolEntries` (`registry.ts:173`); compliance entry in `complianceToolEntries`; no hidden state needed.
- **Handler -> engine mutation**: record append; Night audit mutates status and compliance violations; reinstatement posts a second fee and restores derived status.
- **Scheduler/Night caller**: `settlementSweepsNight` chain -> `auditCertificationsNight` (`lending-night.ts:137`).
- **Persisted state and invariants**: `status`, `suspendedUntilDay/YearIndex`, `lastAuditYearIndex`, `lastAuditPassed`, `programsState.applications` audit markers; `assertCertifications` validates dates/status (`invariants-extra.ts:884-940`).
- **Observation/alert**: reinstatement deadline (`src/farmbench/engine/observe-alerts.ts:686-703`), compliance requirement row with `enablingTool: reinstate_certification` (`compliance.ts:973-991`).
- **Ledger/NAV settlement**: 50,000-cent fraud fine (cash and/or accounts payable) and the reinstatement fee; NAV treats a suspended application as a negative (`scoring.ts:893-904`).

## Notes

The audit is a draw, not a booked appointment: `seededAuditSchedule` in `get_certifications` enumerates the same draw deterministically (`certification.ts:41-73`) and marks it `bookable: false`. That satisfies "seeded and consequential" rather than advisory.
