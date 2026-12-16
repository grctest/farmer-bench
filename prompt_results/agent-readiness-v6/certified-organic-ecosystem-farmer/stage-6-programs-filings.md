# Stage 6 - Programs and filings

Goal: grants, acreage report, document closure, program rejection codes, FSA election/payment days, spot checks, CRP rental and disaster prerequisites, with approvals reaching Night cash/receivable settlement and negative recovery paths.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `apply_grant`, `file_acreage_report`, `close_program_documents` in `programsToolEntries`/finance tools | committed-artifact |
| Reachable | pass | eligibility derived from persisted elections, acreage reports, AGI/base acres and conservation | committed-artifact |
| Executed | pass | `postFsaArcPlc` rechecks eligibility at Night and posts once per year; `crpRentalNight` pays under a `crp_paid:<year>` marker | committed-artifact |
| Effective | pass | rejections surface as `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING` | committed-artifact |
| Observable / recoverable | pass | `get_disaster_aid_status` and `get_fsa_payment` are read-only disclosures; withheld reasons reported |
| Settled / durable | pass | double guard: `fsa_paid:<year>:<crop>` marker and `fsa-arc-plc-payment:` ledger once key | committed-artifact |

## Trace

- Tools: `apply_grant`, `file_acreage_report`, `close_program_documents`, `get_fsa_payment`, `enroll_crp`.
- Owner symbols: `src/farmbench/engine/programs.ts#postFsaArcPlc`, `#fsaEligibilityForState`, `#programStackingConflict`, `#allocateExtendedPrograms`, `#crpEnrollmentEffects`; `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`.
- Ledger/NAV: FSA receivables and cash, CRP rent, disaster aid.

## Findings

None confirmed.
