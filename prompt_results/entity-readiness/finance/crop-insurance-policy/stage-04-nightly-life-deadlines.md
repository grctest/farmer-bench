# Stage 4 - Nightly life and deadlines

Verdict: **Pass** (source-verified). Premium billing and year-end settlement run in the finance Night chain, every deadline has a specific effect, and missed deadlines are non-destructive (coverage denial/void rather than cash seizure).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Premium billed on the due day | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` (premiumDueDay, coverage year, once via `premiumBilledYearIndex`) | source-verified | Pass |
| Year-end settlement | `#insuranceSettlementNight` on day 365, once via `settledYear` | source-verified | Pass |
| Claim deadline | `report_crop_loss` enforces the Dec-10 cutoff from the persisted policy (`policyDeadlineDay(policy,'dec10CutoffDay')`) | source-verified | Pass |
| Notice timeliness | `#rmaClaimTimeliness` -> `claimNoticeMet`, adjuster hold (`adjusterHoldDays`) | source-verified | Pass |
| Coverage voiding filings | `#coverageVoidForFilings` for `acreage_report` and `insurance_sales_closing` compliance filings | source-verified | Pass |
| Missed deadline non-destructive | no cash is seized; indemnity is denied with a notice | source-verified | Pass |
| Deadline alerts | `src/farmbench/engine/observe-alerts.ts` RMA deadline rows (line ~638) | source-verified | Pass |
| Premium in the obligation wall | `src/farmbench/engine/finance/obligations-night.ts` includes policies due within the horizon | source-verified | Pass |

## Trace

Enrollment -> Night `insuranceBillingNight` -> `insuranceSettlementNight` -> notices -> `get_insurance_status`. Claim path: `report_crop_loss` -> policy claim fields -> readiness at settlement.

## Gaps

None.
