# Stage 5 - Live path versus advisory

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `recordCertificationPractice` is called by the record tool | source-verified | `src/farmbench/tools/registry/certification.ts:346-350` |
| `certificationAuditFires` is a seeded draw used by Night and by the sale resolver | source-verified | `src/farmbench/engine/certifications.ts:569-588`, callers `:724-729`, `:1078-1084` |
| `auditCertificationsNight` runs inside the Night settlement chain | source-verified | `src/farmbench/engine/finance/lending-night.ts:135-149`; chain described at `lat.md/finance-night.md:47` |
| `suspendCertification` persists status and suspension bounds | source-verified | `certifications.ts:868-891`; called `:754-758`, `:1090-1094` |
| Skipped draws are recorded, not treated as passes | source-verified | `certifications.ts:749-752`, `:771-785`; exposed at `certification.ts:468-472` |
| Suspension zeroes the premium and posts a violation/fine | source-verified | `certifications.ts:1088-1129`; `settleCertificationFraudFines` `:605-669` |
| Reinstatement is a live paid tool | source-verified | `src/farmbench/tools/registry/compliance.ts:1036-1180`; `reinstateCertification` (`certifications.ts:913-954`) |
| Records completeness drives observation and the sale gate | source-verified | `observe-views.ts:1198-1202`; `certifications.ts:712`, `:1074` |

## Complete trace

- **Public tools**: `log_certification_record`, `get_certifications`, `reinstate_certification`.
- **Registration/availability**: `registry.ts:173`; compliance registry entry.
- **Handler -> engine mutation**: record append; Night suspension; reinstatement fee and restoration.
- **Scheduler/Night caller**: `settlementSweepsNight` -> `auditCertificationsNight`.
- **Persisted state and invariants**: `status`, `suspendedUntil*`, `lastAuditYearIndex`, `lastAuditPassed`, audit markers; validated by `assertCertifications`.
- **Observation/alert**: reinstatement deadline (`src/farmbench/engine/observe-alerts.ts:686-703`); compliance rows (`compliance.ts:973-991`).
- **Ledger/NAV settlement**: fraud fine and reinstatement fee; suspended application counts negative in NAV (`scoring.ts:893-904`).

## Notes

No finding. The seeded, non-bookable audit schedule (`certification.ts:41-73`) is the intended design, not an advisory stub.
