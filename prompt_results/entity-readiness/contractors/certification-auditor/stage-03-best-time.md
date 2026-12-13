# Stage 3 - Best time to engage

Verdict: **Partially functional.** Transition lead time is enforced, but the audit-schedule readout misstates how often audits happen.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Transition end = start + transition_years x 365 | `certifications.ts#certificationStatus:100-106`; `createCertificationApplication:806-821` | source-verified |
| A long transition cannot finish in the run without confirmation | `#certificationUnreachableThisRun:187-192`; `apply_certification` `CONFIRM_REQUIRED` (`registry/certification.ts:157-177`) | source-verified |
| The agent can see remaining days and reachability before paying | `get_certifications` `daysRemaining`/`reachableThisRun` (`registry/certification.ts:436-455`) | source-verified |
| Audit probability is published | `availablePrograms.auditProbabilityPct` (`:418`) | source-verified |
| Seeded audit draw follows the probability per day | `certificationAuditFires:569-588` | source-verified |
| Night audit runs at most once per application-year | `certificationNightAuditKey:590-596`; marker check `:715-722` | source-verified |
| Status schedule lists every firing day (365-day scan) | `seededAuditSchedule:41-73` | source-verified |

## Trace

`get_certifications` -> transition days + audit schedule -> `apply_certification` -> fee -> transition -> certified.

## Notes

- Best practice: enroll in a zero-transition program (organic_transitional, local_csa, or welfare/grass-fed/pollinator as catalogued) or early enough for a multi-year program; file records before the first Night with incomplete records.
- CERT-02: the schedule readout overstates the Night audit frequency.
