# Stage 2 - Certification

Goal: apply, eligibility/acres/crops, transition days, record practices, audit firing, suspension, premium; test `organic_transitional` vs multi-year `organic`.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `apply_certification`, `log_certification_record`, `get_certifications` in `certificationToolEntries` | committed-artifact |
| Reachable | pass | enrolment refuses a transition that cannot finish in 365 days unless explicitly confirmed | committed-artifact |
| Executed | pass | `auditCertificationsNight` is called by `src/farmbench/engine/finance/lending-night.ts:134`; suspension lapses from the clock | source-verified (caller) + committed-artifact |
| Effective | **partial** | `organic` requires `transition_years: 3` -> `certificationUnreachableThisRun` returns "carryover only: the 3-year transition cannot finish in this run" (`certifications.ts:191,217-223`); only `organic_transitional` (`transition_years: 0`, 9% premium) can pay in-season | source-verified |
| Observable / recoverable | pass | status, days remaining, paid in-season reinstatement (`certificationDaysUntilReinstatement`, `certificationReinstatementFeeCents`) | committed-artifact |
| Settled / durable | pass | failed audit can zero the premium even while a definition is active; `resolveCertificationSale` is one gate for crop, livestock and specialty outlets | committed-artifact |

## Trace

- Tools: `apply_certification`, `log_certification_record`, `get_certifications`.
- Owner symbols: `src/farmbench/engine/certifications.ts#createCertificationApplication`, `#certificationDaysRemaining`, `#certificationRecordsComplete`, `#certificationAuditFires`, `#suspendCertification`, `#resolveCertificationSale`, `#ORGANIC_TRANSITIONAL_DEFINITION`.
- Night caller: `auditCertificationsNight` from the lending Night pass.
- Catalog: `src/farmbench/catalog/data/certifications/*.json` (`organic` 3-year transition; `organic_transitional` 0 years, 9%).
- Ledger/NAV: application fee, per-acre audit fee, premium.

## Findings

- **F09-01 (Medium)** the multi-year organic program cannot complete inside the 365-day horizon; only the transitional claim pays. The limitation is disclosed, so this is a horizon/product limitation rather than a silent bug.
