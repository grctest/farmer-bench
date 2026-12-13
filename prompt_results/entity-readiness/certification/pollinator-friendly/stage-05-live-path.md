# Stage 5 - Live path versus advisory

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `recordCertificationPractice` is called by the record tool | source-verified | `src/farmbench/tools/registry/certification.ts:346-350` |
| `certificationAuditFires` is a seeded draw used by Night and the sale resolver | source-verified | `src/farmbench/engine/certifications.ts:569-588`, callers `:724-729`, `:1078-1084` |
| `auditCertificationsNight` runs in the Night chain | source-verified | `src/farmbench/engine/finance/lending-night.ts:135-149`; `lat.md/finance-night.md:47` |
| `suspendCertification` persists status and dates | source-verified | `certifications.ts:868-891`; called `:754-758`, `:1090-1094` |
| Skipped draws are recorded as skipped | source-verified | `certifications.ts:749-785`; `certification.ts:468-472` |
| Suspension is consequential (premium zero, violation, fine) | source-verified | `certifications.ts:1088-1129` |
| `certificationRecordsComplete` is used by observation and the sale gate | source-verified | `observe-views.ts:1198-1202`; `certifications.ts:712`, `:1074` |
| The pollinator practice predicates are live callers | source-verified | `certificationLowDriftTicketRecorded` and `certificationHabitatWorkRecorded` called from `certificationPracticeReady` (`certifications.ts:446-455`) |

## Complete trace

- **Public tools**: `log_certification_record`, `get_certifications`, `reinstate_certification` (`src/farmbench/tools/registry/compliance.ts:1036`).
- **Registration/availability**: `registry.ts:173`; compliance registry.
- **Handler -> engine mutation**: record append; Night suspension; paid reinstatement.
- **Scheduler/Night caller**: `settlementSweepsNight` -> `auditCertificationsNight`.
- **Persisted state and invariants**: suspension fields and audit markers (`invariants-extra.ts:884-940`).
- **Observation/alert**: reinstatement deadline (`src/farmbench/engine/observe-alerts.ts:686-703`); compliance rows (`compliance.ts:973-991`).
- **Ledger/NAV settlement**: fraud fine; reinstatement fee; NAV negative when suspended (`scoring.ts:893-904`).

## Notes

No finding: each named helper has a live caller and a persisted consequence.
