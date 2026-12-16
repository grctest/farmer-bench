# Stage 2 - Plan and fees (file_report mmp, construction review)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `file_report` with `report_type` `mmp`, `mmp_initial`, `mmp_annual_update`; `record_construction_review`; `get_nmp_status`. |
| Reachable | pass | Applicability is AU-threshold based; construction review triggers above `CONSTRUCTION_REVIEW_AU_THRESHOLD` (1,000 AU). |
| Executed | pass | Initial and annual fees are bounded (`MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_MIN_CENTS`..`MMP_ANNUAL_FEE_CAP_CENTS`), anniversary timing is tracked, and the filing persists on the plan. |
| Effective | pass | Soil-test and P-index cadence fields derive from the filed year; 5-year retention is recorded. |
| Observable / recoverable | pass | Status reports the fee quote, cadence and the explicit simulation-only/no-external-submission marker. |
| Settled / durable | pass | Fees post to the ledger once; the plan persists.
| Repeatable / economical | pass | Annual update path repeats. |

## Trace

- Tools: `file_report`, `record_construction_review`, `get_nmp_status`, `get_mmp_status`.
- Engine: `manureManagementAnnualFeeCents`, `mmpConstructionPermitFeeCents`, `mmpSoilSamplesRequired`, `mmpAnniversaryMonthDue`, `syntheticNmpThresholdEnforcementStatus`, `recordConstructionReview`.
- Night caller: deadline sweep (stage 6).
- Persisted state: `ManureManagementPlanState` (5-year records).
- Observation/alert: MMP notices.
- Ledger/NAV: fee debit.
- Exact symbols as above.

## Notes

Mandatory MMP path is distinct from `get_nmp_status` synthetic N-plan reporting; synthetic NMP enforcement remains explicitly disabled. No defect found.
